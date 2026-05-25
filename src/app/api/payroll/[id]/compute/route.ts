import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, notFound, badRequest, isAdmin } from "@/lib/api";
import { computePayroll } from "@/lib/payroll";

// POST /api/payroll/:id/compute — run payroll for all active employees in period
export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const period = await prisma.payrollPeriod.findFirst({ where: { id, companyId } });
  if (!period) return notFound("Payroll period not found");
  if (period.status === "paid") return badRequest("Cannot recompute a paid payroll period.");

  const settings = await prisma.companySettings.findUnique({ where: { companyId } });

  // Get all active employees
  const employees = await prisma.user.findMany({
    where: { companyId, status: "active" },
    select: {
      id: true, basicSalary: true, dailyRate: true, hourlyRate: true, employmentType: true,
    },
  });

  // Get attendance records within the period
  const attendance = await prisma.attendanceRecord.findMany({
    where: {
      companyId,
      approvalStatus: "approved",
      date: { gte: period.startDate, lte: period.endDate },
    },
    select: { userId: true, status: true, overtimeHours: true },
  });

  // Get approved loan/cash-advance deductions per employee (with createdAt for amortization)
  const approvedLoans = await prisma.request.findMany({
    where: {
      companyId,
      status: "approved",
      type: { in: ["salary_loan", "cash_advance", "bale"] },
    },
    select: { userId: true, type: true, data: true, createdAt: true },
  });

  // Get all finalized/paid periods (for amortization — tracks how many installments already collected)
  const finalizedPeriods = await prisma.payrollPeriod.findMany({
    where: { companyId, status: { in: ["finalized", "paid"] } },
    select: { startDate: true },
  });

  // Build per-employee attendance map
  const attMap = new Map<string, { days: number; otHours: number }>();
  for (const rec of attendance) {
    const counted = rec.status === "present" || rec.status === "late" || rec.status === "half_day";
    const dayValue = rec.status === "half_day" ? 0.5 : counted ? 1 : 0;
    const cur = attMap.get(rec.userId) ?? { days: 0, otHours: 0 };
    attMap.set(rec.userId, { days: cur.days + dayValue, otHours: cur.otHours + rec.overtimeHours });
  }

  // Loan deduction map with proper amortization
  // Salary loans: monthly installment until loanTerm periods have been finalized since approval
  // Cash advance / bale: deduct once — skip if any finalized period exists after approval
  const loanMap = new Map<string, number>();
  const caMap = new Map<string, number>();
  for (const req of approvedLoans) {
    const d = req.data as Record<string, any>;
    if (req.type === "salary_loan") {
      const loanTerm = Number(d.loanTerm ?? 6);
      const loanAmount = Number(d.loanAmount ?? 0);
      // Count how many finalized/paid periods occurred after this loan was approved
      const installmentsProcessed = finalizedPeriods.filter(
        (p) => new Date(p.startDate) >= new Date(req.createdAt)
      ).length;
      // Skip if loan is already fully paid off
      if (installmentsProcessed >= loanTerm) continue;
      const monthly = (loanAmount * (1 + (settings?.salaryLoanInterestRate ?? 1) / 100)) / loanTerm;
      loanMap.set(req.userId, (loanMap.get(req.userId) ?? 0) + monthly);
    } else {
      // Cash advance / bale — deduct once (skip if already deducted in a finalized period)
      const alreadyDeducted = finalizedPeriods.some(
        (p) => new Date(p.startDate) >= new Date(req.createdAt)
      );
      if (alreadyDeducted) continue;
      caMap.set(req.userId, (caMap.get(req.userId) ?? 0) + Number(d.amount ?? 0));
    }
  }

  // Compute and upsert payroll records
  const upserts = employees.map((emp) => {
    const att = attMap.get(emp.id) ?? { days: 0, otHours: 0 };
    const result = computePayroll({
      basicSalary: emp.basicSalary,
      dailyRate: emp.dailyRate,
      hourlyRate: emp.hourlyRate,
      daysWorked: att.days,
      overtimeHours: att.otHours,
      allowances: 0,
      loanDeductions: loanMap.get(emp.id) ?? 0,
      cashAdvanceDeductions: caMap.get(emp.id) ?? 0,
      settings: {
        overtimeRatePercentage: settings?.overtimeRatePercentage ?? 125,
        nightDifferentialPercentage: settings?.nightDifferentialPercentage ?? 110,
        sssEnabled: settings?.sssEnabled ?? true,
        philhealthEnabled: settings?.philhealthEnabled ?? true,
        pagibigEnabled: settings?.pagibigEnabled ?? true,
        taxEnabled: settings?.taxEnabled ?? true,
      },
    });

    return prisma.payrollRecord.upsert({
      where: { periodId_userId: { periodId: id, userId: emp.id } },
      create: { companyId, periodId: id, userId: emp.id, ...result },
      update: result,
    });
  });

  await prisma.$transaction(upserts);

  // Mark period as processing
  await prisma.payrollPeriod.update({ where: { id }, data: { status: "processing" } });

  return ok({ computed: employees.length });
}

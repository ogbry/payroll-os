import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, badRequest, isManager } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const createRequestSchema = z.object({
  type: z.enum(["overtime", "cash_advance", "salary_loan", "bale", "leave_vacation", "leave_sick"]),
  data: z.record(z.string(), z.any()),
});

// GET /api/requests
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, role, id: userId } = session.user;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? "";
  const type = searchParams.get("type") ?? "";
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 50);

  const where: any = { companyId };

  // Employees can only see their own requests
  if (!isManager(role)) where.userId = userId;

  if (status) where.status = status;
  if (type) where.type = type;

  const [requests, total] = await Promise.all([
    prisma.request.findMany({
      where,
      include: {
        user: { select: { id: true, employeeId: true, firstName: true, lastName: true, department: true } },
        reviewedBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.request.count({ where }),
  ]);

  // Stats
  const [pending, approved, rejected] = await Promise.all([
    prisma.request.count({ where: { ...where, status: "pending" } }),
    prisma.request.count({ where: { ...where, status: "approved" } }),
    prisma.request.count({ where: { ...where, status: "rejected" } }),
  ]);

  return ok({ requests, total, page, limit, stats: { pending, approved, rejected } });
}

// POST /api/requests
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  try {

  const rl = rateLimit(`request:${session.user.id}`, { limit: 20, windowSec: 3600 });
  if (!rl.success) return badRequest("Too many requests submitted. Try again later.");

  const { companyId, id: userId } = session.user;
  const body = await req.json();
  const parsed = createRequestSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const [settings, requestingUser] = await Promise.all([
    prisma.companySettings.findUnique({ where: { companyId } }),
    prisma.user.findUnique({ where: { id: userId }, select: { employmentType: true } }),
  ]);

  // Feature flag checks
  if (parsed.data.type === "cash_advance" && !settings?.allowCashAdvance) {
    return badRequest("Cash advance requests are not enabled for your company.");
  }
  if (parsed.data.type === "salary_loan" && !settings?.allowSalaryLoan) {
    return badRequest("Salary loan requests are not enabled for your company.");
  }
  if (parsed.data.type === "overtime" && !settings?.allowOvertimeRequests) {
    return badRequest("Overtime requests are not enabled for your company.");
  }
  if (parsed.data.type === "bale" && !settings?.allowBale) {
    return badRequest("Bale requests are not enabled for your company.");
  }

  // Leave balance enforcement
  if (parsed.data.type === "leave_vacation" || parsed.data.type === "leave_sick") {
    const isRegular = requestingUser?.employmentType === "regular";
    const requestedDays = Number(parsed.data.data?.totalDays ?? 0);
    if (requestedDays <= 0) return badRequest("Total days must be greater than 0.");

    // Count already approved leave requests of same type this year
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const usedRequests = await prisma.request.findMany({
      where: { companyId, userId, type: parsed.data.type, status: "approved", createdAt: { gte: yearStart } },
      select: { data: true },
    });
    const usedDays = usedRequests.reduce((sum, r) => sum + Number((r.data as any)?.totalDays ?? 0), 0);

    const maxDays = parsed.data.type === "leave_vacation"
      ? (isRegular ? (settings?.vacationLeaveDaysRegular ?? 15) : (settings?.vacationLeaveDaysContractual ?? 0))
      : (isRegular ? (settings?.sickLeaveDaysRegular ?? 15) : (settings?.sickLeaveDaysContractual ?? 0));

    if (usedDays + requestedDays > maxDays) {
      return badRequest(`Insufficient leave balance. You have ${maxDays - usedDays} day(s) remaining.`);
    }
  }

  // Cash advance / salary loan — validate limit and create atomically to prevent
  // double-submit race conditions (two tabs open at the same time bypassing the check).
  const request = await prisma.$transaction(async (tx) => {
    if (parsed.data.type === "cash_advance" || parsed.data.type === "bale") {
      const amount = Number(parsed.data.data?.amount ?? 0);
      const isRegular = requestingUser?.employmentType === "regular";
      const maxAmount = isRegular
        ? (settings?.maxCashAdvanceRegular ?? 10000)
        : (settings?.maxCashAdvanceContractual ?? 5000);
      if (amount > maxAmount) {
        throw new Error(
          `Request amount exceeds the maximum allowed (₱${maxAmount.toLocaleString()}) for your employment type.`
        );
      }
    }

    if (parsed.data.type === "salary_loan") {
      const amount = Number(parsed.data.data?.loanAmount ?? 0);
      const maxLoan = settings?.maxSalaryLoan ?? 50000;
      if (amount > maxLoan) {
        throw new Error(`Loan amount exceeds the maximum allowed (₱${maxLoan.toLocaleString()}).`);
      }
      // Also check for an existing pending loan — prevent stacking pending loans
      const pendingLoan = await tx.request.findFirst({
        where: { companyId, userId, type: "salary_loan", status: "pending" },
      });
      if (pendingLoan) {
        throw new Error("You already have a pending salary loan request.");
      }
    }

    return tx.request.create({
      data: {
        companyId,
        userId,
        type: parsed.data.type,
        data: parsed.data.data,
        status: "pending",
      },
      include: {
        user: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
      },
    });
  });

    return ok(request, 201);
  } catch (err: any) {
    return badRequest(err.message ?? "Failed to submit request.");
  }
}

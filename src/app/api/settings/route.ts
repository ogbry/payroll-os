import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, badRequest, isAdmin } from "@/lib/api";
import { z } from "zod";

const settingsSchema = z.object({
  overtimeRatePercentage: z.number().min(100).max(300).optional(),
  nightDifferentialPercentage: z.number().min(100).max(200).optional(),
  maxCashAdvanceRegular: z.number().min(0).optional(),
  maxCashAdvanceContractual: z.number().min(0).optional(),
  maxSalaryLoan: z.number().min(0).optional(),
  salaryLoanInterestRate: z.number().min(0).max(100).optional(),
  payPeriod: z.enum(["weekly", "biweekly", "semi_monthly", "monthly"]).optional(),
  workStartTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  workEndTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  breakDuration: z.number().min(0).max(240).optional(),
  graceMinutes: z.number().min(0).max(60).optional(),
  workingDays: z.string().optional(),
  vacationLeaveDaysRegular: z.number().min(0).optional(),
  sickLeaveDaysRegular: z.number().min(0).optional(),
  vacationLeaveDaysContractual: z.number().min(0).optional(),
  sickLeaveDaysContractual: z.number().min(0).optional(),
  sssEnabled: z.boolean().optional(),
  philhealthEnabled: z.boolean().optional(),
  pagibigEnabled: z.boolean().optional(),
  taxEnabled: z.boolean().optional(),
  biometricEnabled: z.boolean().optional(),
  manualEntryEnabled: z.boolean().optional(),
  manualEntryRequiresApproval: z.boolean().optional(),
  allowOvertimeRequests: z.boolean().optional(),
  allowCashAdvance: z.boolean().optional(),
  allowSalaryLoan: z.boolean().optional(),
  allowBale: z.boolean().optional(),
});

// GET /api/settings
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId } = session.user;

  const [company, settings] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId }, select: { id: true, name: true, slug: true, plan: true } }),
    prisma.companySettings.findUnique({ where: { companyId } }),
  ]);

  return ok({ company, settings });
}

// PATCH /api/settings
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { companyId } = session.user;
  const body = await req.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const settings = await prisma.companySettings.upsert({
    where: { companyId },
    create: { companyId, ...parsed.data },
    update: parsed.data,
  });

  return ok(settings);
}

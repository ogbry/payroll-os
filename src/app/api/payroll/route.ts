import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, badRequest, isAdmin } from "@/lib/api";
import { z } from "zod";

const createPeriodSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  label: z.string().optional(),
});

// GET /api/payroll — list pay periods
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { companyId } = session.user;
  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);

  const [periods, total] = await Promise.all([
    prisma.payrollPeriod.findMany({
      where: { companyId },
      orderBy: { startDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { _count: { select: { records: true } } },
    }),
    prisma.payrollPeriod.count({ where: { companyId } }),
  ]);

  return ok({ periods, total, page, limit });
}

// POST /api/payroll — create pay period
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { companyId } = session.user;
  const body = await req.json();
  const parsed = createPeriodSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const { startDate, endDate, label } = parsed.data;

  // Prevent overlapping periods
  const existing = await prisma.payrollPeriod.findFirst({
    where: {
      companyId,
      OR: [
        { startDate: { lte: new Date(endDate) }, endDate: { gte: new Date(startDate) } },
      ],
    },
  });
  if (existing) return badRequest("A payroll period already exists for those dates.");

  const period = await prisma.payrollPeriod.create({
    data: {
      companyId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      label: label ?? `${startDate} — ${endDate}`,
      status: "draft",
    },
  });

  return ok(period, 201);
}

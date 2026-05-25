import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized } from "@/lib/api";

// GET /api/payroll/me — current employee's own payroll records across all periods
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, id: userId } = session.user;
  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 12);

  const [records, total] = await Promise.all([
    prisma.payrollRecord.findMany({
      where: { companyId, userId },
      include: {
        period: true,
      },
      orderBy: { period: { startDate: "desc" } },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.payrollRecord.count({ where: { companyId, userId } }),
  ]);

  return ok({ records, total, page, limit });
}

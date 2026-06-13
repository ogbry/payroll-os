import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, notFound, badRequest, isAdmin } from "@/lib/api";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["draft", "processing", "finalized", "paid"]).optional(),
  label: z.string().optional(),
});

// GET /api/payroll/:id — period detail with all records
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const period = await prisma.payrollPeriod.findFirst({
    where: { id, companyId },
    include: {
      records: {
        include: {
          user: {
            select: {
              id: true, employeeId: true, firstName: true, lastName: true,
              department: true, position: true, dailyRate: true, basicSalary: true,
            },
          },
        },
        orderBy: { user: { lastName: "asc" } },
      },
    },
  });

  if (!period) return notFound("Payroll period not found");
  return ok(period);
}

// PATCH /api/payroll/:id — update status or label
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const existing = await prisma.payrollPeriod.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Payroll period not found");

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const updated = await prisma.payrollPeriod.update({ where: { id, companyId }, data: parsed.data });
  return ok(updated);
}

// DELETE /api/payroll/:id — only draft periods can be deleted
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const existing = await prisma.payrollPeriod.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Payroll period not found");
  if (existing.status !== "draft") return badRequest("Only draft periods can be deleted.");

  await prisma.payrollPeriod.delete({ where: { id, companyId } });
  return ok({ deleted: true });
}

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, notFound, badRequest, isAdmin } from "@/lib/api";
import bcrypt from "bcryptjs";
import { z } from "zod";

const updateSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(["admin", "supervisor", "employee_regular", "employee_contractual"]).optional(),
  employmentType: z.enum(["regular", "contractual"]).optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  dateHired: z.string().optional(),
  status: z.enum(["active", "inactive", "on_leave"]).optional(),
  basicSalary: z.number().optional(),
  dailyRate: z.number().optional(),
  hourlyRate: z.number().optional(),
});

// GET /api/employees/:id
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id } = await params;
  const { companyId, role, id: userId } = session.user;

  // Employees can only view their own profile; admins can view any
  if (!isAdmin(role) && id !== userId) return forbidden();

  const employee = await prisma.user.findFirst({ where: { id, companyId } });
  if (!employee) return notFound("Employee not found");

  const { password, ...sanitized } = employee;
  return ok(sanitized);
}

// PATCH /api/employees/:id
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const existing = await prisma.user.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Employee not found");

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const { password, dateHired, ...rest } = parsed.data;
  const updateData: any = { ...rest };
  if (password) updateData.password = await bcrypt.hash(password, 12);
  if (dateHired) updateData.dateHired = new Date(dateHired);

  const updated = await prisma.user.update({ where: { id, companyId }, data: updateData });
  const { password: _, ...sanitized } = updated;
  return ok(sanitized);
}

// DELETE /api/employees/:id
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const existing = await prisma.user.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Employee not found");

  // Soft-delete by setting status to inactive
  const updated = await prisma.user.update({ where: { id, companyId }, data: { status: "inactive" } });
  const { password, ...sanitized } = updated;
  return ok(sanitized);
}

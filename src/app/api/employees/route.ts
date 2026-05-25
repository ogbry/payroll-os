import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, badRequest, isAdmin } from "@/lib/api";
import bcrypt from "bcryptjs";
import { z } from "zod";

const createEmployeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6).optional().default("changeme123"),
  role: z.enum(["admin", "supervisor", "employee_regular", "employee_contractual"]),
  employmentType: z.enum(["regular", "contractual"]).default("regular"),
  department: z.string().optional(),
  position: z.string().optional(),
  dateHired: z.string().optional(),
  basicSalary: z.number().optional().default(0),
  dailyRate: z.number().optional().default(0),
  hourlyRate: z.number().optional().default(0),
});

// GET /api/employees
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, role } = session.user;
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const department = searchParams.get("department") ?? "";
  const status = searchParams.get("status") ?? "";
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 50);

  const where: any = { companyId };
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { employeeId: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }
  if (department) where.department = department;
  if (status) where.status = status;

  // Non-admins can only see basic info (not salary/compensation)
  const select = isAdmin(role)
    ? undefined
    : {
        id: true, employeeId: true, firstName: true, lastName: true,
        email: true, role: true, employmentType: true, department: true,
        position: true, avatar: true, dateHired: true, status: true,
        createdAt: true,
      };

  const [employees, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: select as any,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  // Never expose password
  const sanitized = employees.map(({ password, ...e }: any) => e);

  return ok({ employees: sanitized, total, page, limit });
}

// POST /api/employees
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isAdmin(session.user.role)) return forbidden();

  const body = await req.json();
  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const { companyId } = session.user;
  const { email, password, dateHired, ...rest } = parsed.data;

  // Check email uniqueness within company
  const existing = await prisma.user.findUnique({ where: { companyId_email: { companyId, email } } });
  if (existing) return badRequest("An employee with this email already exists.");

  const hashedPassword = await bcrypt.hash(password, 12);

  // Generate employee ID atomically inside a transaction to prevent duplicates
  // under concurrent requests.
  const employee = await prisma.$transaction(async (tx) => {
    const count = await tx.user.count({ where: { companyId } });
    const employeeId = `EMP-${String(count + 1).padStart(4, "0")}`;
    return tx.user.create({
      data: {
        companyId,
        employeeId,
        email,
        password: hashedPassword,
        dateHired: dateHired ? new Date(dateHired) : null,
        ...rest,
      },
    });
  });

  const { password: _, ...sanitized } = employee;
  return ok(sanitized, 201);
}

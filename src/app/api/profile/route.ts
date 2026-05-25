import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, badRequest } from "@/lib/api";
import { z } from "zod";

const updateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  department: z.string().optional(),
  position: z.string().optional(),
});

// GET /api/profile — current user's own profile
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id: userId } = session.user;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, employeeId: true, firstName: true, lastName: true,
      email: true, department: true, position: true, role: true,
      employmentType: true, dateHired: true, basicSalary: true,
      dailyRate: true, status: true, createdAt: true,
    },
  });

  if (!user) return unauthorized();
  return ok(user);
}

// PATCH /api/profile — update own profile (limited fields)
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id: userId } = session.user;
  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  // Filter out undefined values so Prisma doesn't overwrite with null
  const data = Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined)
  );

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true, employeeId: true, firstName: true, lastName: true,
      email: true, department: true, position: true, role: true,
      employmentType: true, dateHired: true,
    },
  });

  return ok(user);
}

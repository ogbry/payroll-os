import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, notFound, badRequest, isManager } from "@/lib/api";
import { z } from "zod";

const patchSchema = z.object({
  timeIn: z.string().optional(),
  timeOut: z.string().optional(),
  status: z.enum(["present", "late", "absent", "half_day", "on_leave"]).optional(),
  approvalStatus: z.enum(["approved", "pending", "rejected"]).optional(),
  overtimeHours: z.number().min(0).optional(),
  remarks: z.string().optional(),
});

// PATCH /api/attendance/:id
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isManager(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId } = session.user;

  const existing = await prisma.attendanceRecord.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Attendance record not found");

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const { timeIn, timeOut, ...rest } = parsed.data;
  const updateData: any = { ...rest };
  if (timeIn !== undefined) updateData.timeIn = timeIn ? new Date(timeIn) : null;
  if (timeOut !== undefined) updateData.timeOut = timeOut ? new Date(timeOut) : null;

  const updated = await prisma.attendanceRecord.update({
    where: { id, companyId },
    data: updateData,
    include: {
      user: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
    },
  });

  return ok(updated);
}

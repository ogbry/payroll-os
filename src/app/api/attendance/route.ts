import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, badRequest, isAdmin, isManager } from "@/lib/api";
import { z } from "zod";

const timeInSchema = z.object({
  userId: z.string().optional(),
  inputMethod: z.enum(["biometric", "manual"]).default("manual"),
  remarks: z.string().optional(),
});

const manualEntrySchema = z.object({
  userId: z.string(),
  date: z.string(),
  timeIn: z.string().optional(),
  timeOut: z.string().optional(),
  status: z.enum(["present", "late", "absent", "half_day", "on_leave"]),
  inputMethod: z.enum(["biometric", "manual"]).default("manual"),
  overtimeHours: z.number().min(0).default(0),
  remarks: z.string().optional(),
});

// GET /api/attendance
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, role, id: userId } = session.user;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") ?? new Date().toISOString().split("T")[0];
  const targetUserId = searchParams.get("userId");
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 50);

  const where: any = { companyId };

  if (!isManager(role)) {
    // Employees can only view their own attendance
    where.userId = userId;
  } else if (targetUserId) {
    where.userId = targetUserId;
  }

  const dateObj = new Date(date);
  const nextDay = new Date(dateObj);
  nextDay.setDate(nextDay.getDate() + 1);
  where.date = { gte: dateObj, lt: nextDay };

  const [records, total] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where,
      include: {
        user: {
          select: { id: true, employeeId: true, firstName: true, lastName: true, department: true, position: true },
        },
      },
      orderBy: { timeIn: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.attendanceRecord.count({ where }),
  ]);

  return ok({ records, total, date });
}

// POST /api/attendance — time-in or manual entry
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, role, id: userId } = session.user;
  const body = await req.json();

  // Manual full-entry (admin/supervisor only)
  if (body.date && isManager(role)) {
    const parsed = manualEntrySchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0].message);

    const { userId: targetId, date, timeIn, timeOut, ...rest } = parsed.data;

    // Verify employee belongs to company
    const employee = await prisma.user.findFirst({ where: { id: targetId, companyId } });
    if (!employee) return badRequest("Employee not found");

    const dateObj = new Date(date);

    const record = await prisma.attendanceRecord.upsert({
      where: { userId_date: { userId: targetId, date: dateObj } },
      create: {
        companyId,
        userId: targetId,
        date: dateObj,
        timeIn: timeIn ? new Date(timeIn) : null,
        timeOut: timeOut ? new Date(timeOut) : null,
        ...rest,
      },
      update: {
        timeIn: timeIn ? new Date(timeIn) : undefined,
        timeOut: timeOut ? new Date(timeOut) : undefined,
        ...rest,
      },
      include: {
        user: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
      },
    });

    return ok(record, 201);
  }

  // Self time-in / time-out
  const parsed = timeInSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  // Inactive employees cannot clock in
  const currentUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentUser || currentUser.status === "inactive") {
    return badRequest("Your account is inactive. Please contact your administrator.");
  }

  const settings = await prisma.companySettings.findUnique({ where: { companyId } });
  const now = new Date();
  // Build today's date using local time components so PH timezone (UTC+8)
  // doesn't roll back to yesterday when expressed in UTC.
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const today = new Date(`${yyyy}-${mm}-${dd}`);

  // Wrap in a serializable transaction to prevent race conditions
  // (two simultaneous clock-in taps would both try to create the same record)
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (!existing) {
      // First punch = time-in
      const [hours, mins] = (settings?.workStartTime ?? "08:00").split(":").map(Number);
      const expectedStart = new Date(today);
      expectedStart.setHours(hours, mins + (settings?.graceMinutes ?? 15), 0);
      const isLate = now > expectedStart;
      const requiresApproval =
        parsed.data.inputMethod === "manual" && (settings?.manualEntryRequiresApproval ?? true);

      const record = await tx.attendanceRecord.create({
        data: {
          companyId, userId, date: today, timeIn: now,
          inputMethod: parsed.data.inputMethod,
          status: isLate ? "late" : "present",
          approvalStatus: requiresApproval ? "pending" : "approved",
          remarks: parsed.data.remarks,
        },
        include: { user: { select: { id: true, employeeId: true, firstName: true, lastName: true } } },
      });
      return { action: "time_in", record };
    }

    if (!existing.timeOut) {
      // Second punch = time-out, compute overtime
      const [endH, endM] = (settings?.workEndTime ?? "17:00").split(":").map(Number);
      const expectedEnd = new Date(today);
      expectedEnd.setHours(endH, endM, 0);
      const overtimeMs = Math.max(0, now.getTime() - expectedEnd.getTime());
      const overtimeHours = overtimeMs / (1000 * 60 * 60);

      const record = await tx.attendanceRecord.update({
        where: { id: existing.id },
        data: { timeOut: now, overtimeHours },
        include: { user: { select: { id: true, employeeId: true, firstName: true, lastName: true } } },
      });
      return { action: "time_out", record };
    }

    return { action: "already_complete", record: existing };
  });

  if (result.action === "already_complete") {
    return badRequest("Attendance already completed for today.");
  }

  if (result.action === "time_in") {
    return ok({ action: "time_in", record: result.record }, 201);
  }

  // time_out
  return ok({ action: "time_out", record: result.record });
}

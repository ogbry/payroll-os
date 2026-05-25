import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized } from "@/lib/api";

// GET /api/leave — returns leave balance and history for the current user
export async function GET(_req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId, id: userId } = session.user;
  const yearStart = new Date(new Date().getFullYear(), 0, 1);

  const [settings, approvedLeave, pendingLeave] = await Promise.all([
    prisma.companySettings.findUnique({ where: { companyId } }),
    prisma.request.findMany({
      where: {
        companyId,
        userId,
        type: { in: ["leave_vacation", "leave_sick"] },
        status: "approved",
        createdAt: { gte: yearStart },
      },
      select: { type: true, data: true, createdAt: true },
    }),
    prisma.request.findMany({
      where: {
        companyId,
        userId,
        type: { in: ["leave_vacation", "leave_sick"] },
        status: "pending",
        createdAt: { gte: yearStart },
      },
      select: { type: true, data: true },
    }),
  ]);

  const usedVacation = approvedLeave
    .filter((r) => r.type === "leave_vacation")
    .reduce((sum, r) => sum + Number((r.data as any)?.totalDays ?? 0), 0);

  const usedSick = approvedLeave
    .filter((r) => r.type === "leave_sick")
    .reduce((sum, r) => sum + Number((r.data as any)?.totalDays ?? 0), 0);

  const pendingVacation = pendingLeave
    .filter((r) => r.type === "leave_vacation")
    .reduce((sum, r) => sum + Number((r.data as any)?.totalDays ?? 0), 0);

  const pendingSick = pendingLeave
    .filter((r) => r.type === "leave_sick")
    .reduce((sum, r) => sum + Number((r.data as any)?.totalDays ?? 0), 0);

  // Fetch user employment type for correct entitlement
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { employmentType: true } });
  const isRegular = user?.employmentType === "regular";

  const maxVacation = isRegular
    ? (settings?.vacationLeaveDaysRegular ?? 15)
    : (settings?.vacationLeaveDaysContractual ?? 0);
  const maxSick = isRegular
    ? (settings?.sickLeaveDaysRegular ?? 15)
    : (settings?.sickLeaveDaysContractual ?? 0);

  return ok({
    vacation: { max: maxVacation, used: usedVacation, pending: pendingVacation, remaining: maxVacation - usedVacation },
    sick: { max: maxSick, used: usedSick, pending: pendingSick, remaining: maxSick - usedSick },
  });
}

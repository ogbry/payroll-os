import { getSession, ok, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/prisma";

// GET /api/dashboard — aggregate stats for the dashboard
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const { companyId } = session.user;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    totalEmployees,
    regularCount,
    contractualCount,
    onLeaveCount,
    presentToday,
    lateToday,
    absentToday,
    pendingRequests,
    recentRequests,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { companyId, status: { not: "inactive" } } }),
    prisma.user.count({ where: { companyId, employmentType: "regular", status: { not: "inactive" } } }),
    prisma.user.count({ where: { companyId, employmentType: "contractual", status: { not: "inactive" } } }),
    prisma.user.count({ where: { companyId, status: "on_leave" } }),
    prisma.attendanceRecord.count({ where: { companyId, date: { gte: today, lt: tomorrow }, status: { in: ["present", "late"] } } }),
    prisma.attendanceRecord.count({ where: { companyId, date: { gte: today, lt: tomorrow }, status: "late" } }),
    prisma.attendanceRecord.count({ where: { companyId, date: { gte: today, lt: tomorrow }, status: "absent" } }),
    prisma.request.count({ where: { companyId, status: "pending" } }),
    prisma.request.findMany({
      where: { companyId, status: "pending" },
      include: { user: { select: { id: true, firstName: true, lastName: true, employeeId: true, department: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.attendanceRecord.findMany({
      where: { companyId, date: { gte: today, lt: tomorrow } },
      include: { user: { select: { id: true, firstName: true, lastName: true, employeeId: true } } },
      orderBy: { timeIn: "desc" },
      take: 10,
    }),
  ]);

  const activeEmployees = totalEmployees - onLeaveCount;
  const attendanceRate = activeEmployees > 0 ? ((presentToday / activeEmployees) * 100).toFixed(2) : "0.00";

  return ok({
    stats: {
      totalEmployees,
      regularCount,
      contractualCount,
      onLeaveCount,
      presentToday,
      lateToday,
      absentToday,
      pendingRequests,
      attendanceRate: parseFloat(attendanceRate),
    },
    recentRequests,
    recentActivity,
  });
}

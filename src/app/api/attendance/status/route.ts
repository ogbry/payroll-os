import { getSession, ok, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/prisma";

// GET /api/attendance/status — returns today's clock-in/out state for the current user
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id: userId } = session.user;

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const today = new Date(`${yyyy}-${mm}-${dd}`);

  const record = await prisma.attendanceRecord.findUnique({
    where: { userId_date: { userId, date: today } },
    select: { timeIn: true, timeOut: true },
  });

  return ok({
    hasClockedIn: !!record?.timeIn,
    hasClockedOut: !!record?.timeOut,
  });
}

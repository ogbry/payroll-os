import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, badRequest, getIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your new password"),
});

// POST /api/auth/change-password
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  // Rate-limit: 5 attempts per 15 minutes per IP to prevent brute-forcing
  const rl = rateLimit(`change-pw:${getIp(req)}`, { limit: 5, windowSec: 900 });
  if (!rl.success) return badRequest(`Too many attempts. Try again in ${rl.retryAfter} seconds.`);

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const { currentPassword, newPassword, confirmPassword } = parsed.data;

  if (newPassword !== confirmPassword) {
    return badRequest("New passwords do not match.");
  }

  const { id: userId } = session.user;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) return unauthorized();

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return badRequest("Current password is incorrect.");

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  });

  return ok({ message: "Password changed successfully." });
}

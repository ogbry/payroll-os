import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, ok, unauthorized, forbidden, notFound, badRequest, isManager } from "@/lib/api";
import { z } from "zod";

const reviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  remarks: z.string().optional(),
});

// GET /api/requests/:id
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id } = await params;
  const { companyId, role, id: userId } = session.user;

  const request = await prisma.request.findFirst({
    where: { id, companyId },
    include: {
      user: { select: { id: true, employeeId: true, firstName: true, lastName: true, department: true } },
      reviewedBy: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  if (!request) return notFound("Request not found");
  if (!isManager(role) && request.userId !== userId) return forbidden();

  return ok(request);
}

// PATCH /api/requests/:id — approve or reject
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (!isManager(session.user.role)) return forbidden();

  const { id } = await params;
  const { companyId, id: reviewerId } = session.user;

  const existing = await prisma.request.findFirst({ where: { id, companyId } });
  if (!existing) return notFound("Request not found");
  if (existing.status !== "pending") return badRequest("This request has already been reviewed.");

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues[0].message);

  const updated = await prisma.request.update({
    where: { id },
    data: {
      status: parsed.data.status,
      remarks: parsed.data.remarks,
      reviewedById: reviewerId,
      reviewedAt: new Date(),
    },
    include: {
      user: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
      reviewedBy: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  return ok(updated);
}

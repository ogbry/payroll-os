import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, badRequest } from "@/lib/api";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit, getIp } from "@/lib/rate-limit";

const registerSchema = z.object({
  companyName: z.string().min(2).max(100),
  companySlug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  adminFirstName: z.string().min(1).max(50),
  adminLastName: z.string().min(1).max(50),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(8),
});

// POST /api/companies — public registration endpoint
export async function POST(req: NextRequest) {
  // Rate limit: 5 registrations per IP per hour
  const ip = getIp(req);
  const rl = rateLimit(`register:${ip}`, { limit: 5, windowSec: 3600 });
  if (!rl.success) {
    return NextResponse.json(
      { error: `Too many registration attempts. Try again in ${rl.retryAfter} seconds.` },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0].message);
  }

  const { companyName, companySlug, adminFirstName, adminLastName, adminEmail, adminPassword } =
    parsed.data;

  // Check slug uniqueness
  const existing = await prisma.company.findUnique({ where: { slug: companySlug } });
  if (existing) {
    return badRequest("This company URL is already taken. Please choose another.");
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  const company = await prisma.company.create({
    data: {
      name: companyName,
      slug: companySlug,
      settings: { create: {} }, // default settings
      users: {
        create: {
          employeeId: "ADMIN-001",
          firstName: adminFirstName,
          lastName: adminLastName,
          email: adminEmail,
          password: hashedPassword,
          role: "super_admin",
          employmentType: "regular",
          status: "active",
        },
      },
    },
    include: { settings: true },
  });

  return ok(
    {
      message: "Company registered successfully",
      company: { id: company.id, name: company.name, slug: company.slug },
    },
    201
  );
}

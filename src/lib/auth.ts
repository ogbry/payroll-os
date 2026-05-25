import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit, getIp } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        // Rate limit: 10 login attempts per IP per 15 minutes
        const ip = getIp(request as Request);
        const rl = rateLimit(`login:${ip}`, { limit: 10, windowSec: 900 });
        if (!rl.success) return null; // silently fail — don't reveal limit info

        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findFirst({
          where: { email },
          include: { company: { select: { id: true, name: true, slug: true, isActive: true } } },
        });

        if (!user || !user.company.isActive || user.status === "inactive") {
          return null;
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) return null;

        return {
          id: user.id,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          companyId: user.companyId,
          companyName: user.company.name,
          companySlug: user.company.slug,
          role: user.role,
          employeeId: user.employeeId,
          department: user.department,
          position: user.position,
          avatar: user.avatar,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id ?? "";
        token.companyId = (user as any).companyId;
        token.companyName = (user as any).companyName;
        token.companySlug = (user as any).companySlug;
        token.role = (user as any).role;
        token.employeeId = (user as any).employeeId;
        token.department = (user as any).department;
        token.position = (user as any).position;
        token.avatar = (user as any).avatar ?? "";
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;
      session.user.companyId = token.companyId as string;
      session.user.companyName = token.companyName as string;
      session.user.companySlug = token.companySlug as string;
      session.user.role = token.role as string;
      session.user.employeeId = token.employeeId as string;
      session.user.department = token.department as string;
      session.user.position = token.position as string;
      session.user.avatar = token.avatar as string;
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});

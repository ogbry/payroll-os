import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export type ApiSession = {
  user: {
    id: string;
    email: string;
    name: string;
    companyId: string;
    companyName: string;
    role: string;
    employeeId: string;
  };
};

export async function getSession(): Promise<ApiSession | null> {
  const session = await auth();
  if (!session?.user?.companyId) return null;
  return session as ApiSession;
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export function badRequest(msg: string) {
  return NextResponse.json({ error: msg }, { status: 400 });
}

export function notFound(msg = "Not found") {
  return NextResponse.json({ error: msg }, { status: 404 });
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function getIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export const ADMIN_ROLES = ["super_admin", "admin"];
export const MANAGER_ROLES = ["super_admin", "admin", "supervisor"];

export function isAdmin(role: string) {
  return ADMIN_ROLES.includes(role);
}

export function isManager(role: string) {
  return MANAGER_ROLES.includes(role);
}

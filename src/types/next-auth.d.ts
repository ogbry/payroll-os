import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      image?: string;
      companyId: string;
      companyName: string;
      companySlug: string;
      role: string;
      employeeId: string;
      department: string;
      position: string;
      avatar?: string;
    };
  }

  interface User {
    companyId: string;
    companyName: string;
    companySlug: string;
    role: string;
    employeeId: string;
    department?: string | null;
    position?: string | null;
    avatar?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    companyId: string;
    companyName: string;
    companySlug: string;
    role: string;
    employeeId: string;
    department?: string;
    position?: string;
    avatar?: string;
  }
}

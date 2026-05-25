import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Check if demo company already exists
  const existing = await prisma.company.findUnique({ where: { slug: "demo-company" } });
  if (existing) {
    console.log("Demo company already exists. Skipping seed.");
    return;
  }

  const hashedPassword = await bcrypt.hash("admin123456", 12);

  const company = await prisma.company.create({
    data: {
      name: "Demo Company",
      slug: "demo-company",
      plan: "free",
      settings: { create: {} },
      users: {
        create: [
          {
            employeeId: "ADMIN-001",
            firstName: "Admin",
            lastName: "User",
            email: "admin@demo.com",
            password: hashedPassword,
            role: "super_admin",
            employmentType: "regular",
            department: "Administration",
            position: "System Administrator",
            status: "active",
          },
          {
            employeeId: "EMP-0001",
            firstName: "Maria",
            lastName: "Santos",
            email: "maria@demo.com",
            password: hashedPassword,
            role: "admin",
            employmentType: "regular",
            department: "Operations",
            position: "Branch Manager",
            status: "active",
            dailyRate: 1500,
            hourlyRate: 187.5,
          },
          {
            employeeId: "EMP-0002",
            firstName: "Jose",
            lastName: "Reyes",
            email: "jose@demo.com",
            password: hashedPassword,
            role: "supervisor",
            employmentType: "regular",
            department: "Sales",
            position: "Sales Supervisor",
            status: "active",
            dailyRate: 1200,
            hourlyRate: 150,
          },
          {
            employeeId: "EMP-0003",
            firstName: "Ana",
            lastName: "Cruz",
            email: "ana@demo.com",
            password: hashedPassword,
            role: "employee_regular",
            employmentType: "regular",
            department: "Sales",
            position: "Sales Associate",
            status: "active",
            dailyRate: 600,
            hourlyRate: 75,
          },
          {
            employeeId: "EMP-0004",
            firstName: "Pedro",
            lastName: "Garcia",
            email: "pedro@demo.com",
            password: hashedPassword,
            role: "employee_contractual",
            employmentType: "contractual",
            department: "Logistics",
            position: "Delivery Staff",
            status: "active",
            dailyRate: 500,
            hourlyRate: 62.5,
          },
        ],
      },
    },
  });

  console.log(`✓ Demo company created: ${company.name} (slug: ${company.slug})`);
  console.log("  Login credentials:");
  console.log("  admin@demo.com / admin123456  (Super Admin)");
  console.log("  maria@demo.com / admin123456  (Admin)");
  console.log("  jose@demo.com  / admin123456  (Supervisor)");
  console.log("  ana@demo.com   / admin123456  (Employee)");
  console.log("  pedro@demo.com / admin123456  (Contractual)");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

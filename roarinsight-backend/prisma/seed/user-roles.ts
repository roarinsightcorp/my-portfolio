import { PrismaClient } from "../../generated/prisma/client";

export async function seedUserRoles(prisma: PrismaClient) {
  console.log("🌱 Assigning user roles...");

  const admin = await prisma.user.findUnique({
    where: {
      email:
        process.env.DEFAULT_ADMIN_EMAIL ??
        "admin@roarinsight.com",
    },
  });

  if (!admin) {
    throw new Error("Default administrator not found.");
  }

  const superAdmin = await prisma.role.findUnique({
    where: {
      name: "SUPER_ADMIN",
    },
  });

  if (!superAdmin) {
    throw new Error("SUPER_ADMIN role not found.");
  }

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: superAdmin.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: superAdmin.id,
      assignedBy: "SYSTEM",
    },
  });

  console.log("✅ User roles seeded.");
}
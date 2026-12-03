import { PrismaClient } from "../../generated/prisma/client";

export async function seedProfiles(prisma: PrismaClient) {
  console.log("🌱 Seeding profiles...");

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

  await prisma.profile.upsert({
    where: {
      userId: admin.id,
    },
    update: {},
    create: {
      userId: admin.id,
      firstName: "System",
      lastName: "Administrator",
      bio: "Default system administrator.",
      timezone: "UTC",
    },
  });

  console.log("✅ Profiles seeded.");
}
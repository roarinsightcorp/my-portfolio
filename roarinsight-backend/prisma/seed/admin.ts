import bcrypt from "bcrypt";
import { PrismaClient, UserStatus } from "../../generated/prisma/client";

export async function seedAdmin(prisma: PrismaClient) {
  console.log("🌱 Creating default administrator...");

  const password = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!password) {
    throw new Error("DEFAULT_ADMIN_PASSWORD is missing.");
  }

  const hash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: {
      email:
        process.env.DEFAULT_ADMIN_EMAIL ??
        "admin@roarinsight.com",
    },
    update: {},
    create: {
      email:
        process.env.DEFAULT_ADMIN_EMAIL ??
        "admin@roarinsight.com",
      username:
        process.env.DEFAULT_ADMIN_USERNAME ??
        "admin",
      passwordHash: hash,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  console.log("✅ Administrator created.");
}
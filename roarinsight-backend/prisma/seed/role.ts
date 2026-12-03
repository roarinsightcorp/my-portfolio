import { PrismaClient, RoleType } from "../../generated/prisma/client";

const roles = [
  {
    name: "SUPER_ADMIN",
    description: "Full system access with unrestricted permissions.",
    priority: 1000,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "ADMIN",
    description: "System administrator with high-level management privileges.",
    priority: 900,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "MANAGER",
    description: "Manages departments, teams, and operational resources.",
    priority: 800,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "INSTRUCTOR",
    description: "Creates and manages learning content and courses.",
    priority: 700,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "AUTHOR",
    description: "Creates articles, blogs, documentation, and other content.",
    priority: 600,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "MODERATOR",
    description: "Moderates community discussions and user-generated content.",
    priority: 500,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "SUPPORT",
    description: "Provides customer support and resolves user issues.",
    priority: 400,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "STUDENT",
    description: "Learner enrolled in courses and educational resources.",
    priority: 300,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "CUSTOMER",
    description: "Registered customer with access to purchased products and services.",
    priority: 200,
    roleType: RoleType.SYSTEM,
    isDefault: false,
  },
  {
    name: "USER",
    description: "Default authenticated user role.",
    priority: 100,
    roleType: RoleType.SYSTEM,
    isDefault: true,
  },
];

export async function seedRoles(prisma: PrismaClient) {
  console.log("🌱 Seeding roles...");

  for (const role of roles) {
    await prisma.role.upsert({
      where: {
        name: role.name,
      },
      update: {
        description: role.description,
        priority: role.priority,
        roleType: role.roleType,
        isDefault: role.isDefault,
      },
      create: role,
    });
  }

  console.log(`✅ Seeded ${roles.length} roles.`);
}
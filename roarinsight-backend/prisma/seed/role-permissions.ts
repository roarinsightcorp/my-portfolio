import { PrismaClient } from "../../generated/prisma/client";

const rolePermissionMap = {
  SUPER_ADMIN: [
    "*",
  ],

  ADMIN: [
    "identity.*",
    "catalog.*",
    "inquiries.*",
    "content.*",
    "commerce.*",
    "learning.*",
    "community.*",
    "media.*",
    "analytics.*",
    "administration.audit.read",

    "-administration.system.maintain",
    "-administration.settings.manage",
  ],

  MANAGER: [
    "catalog.solutions.read",
    "catalog.features.read",
    "inquiries.*",
    "content.*",
    "commerce.*",
    "learning.*",
    "community.*",
    "analytics.dashboard.view",
    "analytics.reports.view",
  ],

  INSTRUCTOR: [
    "learning.*",
    "content.articles.*",
    "media.*",
    "identity.profiles.read",
    "identity.profiles.update",
  ],

  AUTHOR: [
    "content.articles.*",
    "content.categories.read",
    "content.tags.*",
    "media.*",
    "identity.profiles.read",
    "identity.profiles.update",
  ],

  MODERATOR: [
    "community.*",
    "content.comments.*",
    "analytics.dashboard.view",
  ],

  SUPPORT: [
    "identity.users.read",
    "inquiries.leads.read",
    "inquiries.leads.update",
    "commerce.quotes.read",
    "commerce.orders.read",
    "commerce.orders.update",
    "commerce.invoices.read",
    "community.reports.read",
    "community.reports.resolve",
  ],

  STUDENT: [
    "learning.courses.read",
    "learning.lessons.read",
    "learning.quizzes.read",
    "learning.assignments.read",
    "learning.enrollments.create",
    "learning.certificates.read",
    "identity.profiles.read",
    "identity.profiles.update",
  ],

  CUSTOMER: [
    "catalog.solutions.read",
    "catalog.features.read",
    "commerce.quotes.read",
    "commerce.quotes.create",
    "commerce.products.read",
    "commerce.orders.read",
    "commerce.orders.create",
    "commerce.invoices.read",
    "commerce.carts.*",
    "identity.profiles.read",
    "identity.profiles.update",
  ],

  USER: [
    "identity.profiles.read",
    "identity.profiles.update",
  ],
} as const;


export async function seedRolePermissions(prisma: PrismaClient) {
  console.log("🌱 Seeding role permissions...");

  const roles = await prisma.role.findMany();

  const permissions = await prisma.permission.findMany();

  const permissionMap = new Map(
    permissions.map((p) => [
      `${p.resource}.${p.action}`,
      p,
    ]),
  );

  for (const role of roles) {
    const rules = rolePermissionMap[
      role.name as keyof typeof rolePermissionMap
    ];

    if (!rules) continue;

    const selected = new Set<string>();

    for (const rule of rules) {
      // Everything
      if (rule === "*") {
        permissions.forEach((p) =>
          selected.add(`${p.resource}.${p.action}`),
        );
        continue;
      }

      // Exclusion
      if (rule.startsWith("-")) {
        const target = rule.substring(1);

        [...selected].forEach((perm) => {
          if (perm.startsWith(target.replace("*", ""))) {
            selected.delete(perm);
          }
        });

        continue;
      }

      // Wildcard
      if (rule.endsWith("*")) {
        const prefix = rule.replace("*", "");

        permissions.forEach((p) => {
          const key = `${p.resource}.${p.action}`;

          if (key.startsWith(prefix)) {
            selected.add(key);
          }
        });

        continue;
      }

      selected.add(rule);
    }

    const rolePermissions = [...selected].flatMap((key) => {
      const permission = permissionMap.get(key);

      return permission
        ? [{ roleId: role.id, permissionId: permission.id }]
        : [];
    });

    if (rolePermissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: rolePermissions,
        skipDuplicates: true,
      });
    }

    console.log(`✔ ${role.name}: ${selected.size} permissions`);
  }

  console.log("✅ Role permissions seeded.");
}
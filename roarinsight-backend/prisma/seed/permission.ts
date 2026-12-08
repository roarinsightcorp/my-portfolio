import { PrismaClient } from "../../generated/prisma/client";

const permissionDefinitions: Record<string, Record<string, readonly string[]>> = {
  identity: {
    users: ["read", "create", "update", "delete"],
    roles: ["read", "create", "update", "delete"],
    permissions: ["read", "create", "update", "delete", "manage"],
    profiles: ["read", "update"],
    sessions: ["read", "revoke"],
  },

  catalog: {
    solutions: ["read", "create", "update", "delete"],
    features: ["read", "create", "update", "delete"],
  },

  inquiries: {
    leads: ["read", "create", "update", "delete", "assign"],
  },

  content: {
    articles: ["read", "create", "update", "delete", "publish"],
    services: ["read", "create", "update", "delete"],
    projects: ["read", "create", "update", "delete"],
    categories: ["read", "create", "update", "delete"],
    tags: ["read", "create", "update", "delete"],
    comments: ["read", "create", "update", "delete", "moderate"],
  },

  commerce: {
    quotes: ["read", "create", "update", "approve", "convert"],
    products: ["read", "create", "update", "delete", "manage"],
    categories: ["read", "create", "update", "delete"],
    orders: ["read", "create", "update", "refund", "cancel"],
    invoices: ["read", "create", "update", "void"],
    carts: ["read", "update"],
    payments: ["read", "verify", "refund", "configure"],
    coupons: ["read", "create", "update", "delete"],
  },

  learning: {
    courses: ["read", "create", "update", "delete", "publish"],
    lessons: ["read", "create", "update", "delete", "manage"],
    enrollments: ["read", "create", "delete"],
    quizzes: ["read", "create", "update", "delete"],
    assignments: ["read", "create", "update", "grade"],
    certificates: ["issue", "revoke", "read"],
  },

  community: {
    posts: ["read", "create", "update", "delete"],
    comments: ["read", "create", "update", "delete", "moderate"],
    forums: ["read", "create", "update", "delete"],
    reports: ["read", "resolve"],
  },

  media: {
    library: ["read"],
    uploads: ["upload", "delete", "update"],
    folders: ["read", "create", "update", "delete"],
  },

  analytics: {
    dashboard: ["view"],
    reports: ["view", "export"],
    metrics: ["view"],
  },

  administration: {
    settings: ["read", "manage"],
    logs: ["view"],
    audit: ["read"],
    jobs: ["run"],
    system: ["maintain"],
  },
};

function titleCase(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export async function seedPermissions(prisma: PrismaClient) {
  console.log("🌱 Seeding permissions...");

  const permissions = Object.entries(permissionDefinitions).flatMap(
    ([module, resources]) =>
      Object.entries(resources).flatMap(([resource, actions]) =>
        actions.map((action) => ({
          resource: `${module}.${resource}`,
          action,
          displayName: `${titleCase(action)} ${titleCase(resource)}`,
          description: `Allows a user to ${action} ${resource} in the ${module} module.`,
        })),
      ),
  );

  await prisma.permission.createMany({
    data: permissions,
    skipDuplicates: true,
  });

  console.log(`✅ Seeded ${permissions.length} permissions.`);
}

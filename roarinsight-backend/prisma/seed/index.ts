import { PrismaClient } from "../../generated/prisma/client";

import { seedRoles } from "./role";
import { seedPermissions } from "./permission";
import { seedRolePermissions } from "./role-permissions";
import { seedAdmin } from "./admin";
import { PrismaPg } from "@prisma/adapter-pg";
import { seedUserRoles } from "./user-roles";
import { seedProfiles } from "./profiles";
import { seedCompanyAndPortfolio } from "./company";
import { seedCatalogFeatures } from "./catalog-features";
import { seedCatalogSolutions } from "./catalog-solutions";
import { seedAcademyAndContent } from "./academy";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
});


export async function seed() {
  try {
    await seedRoles(prisma);

    await seedPermissions(prisma);

    await seedRolePermissions(prisma);

    await seedAdmin(prisma);

    await seedProfiles(prisma);

    await seedUserRoles(prisma);

    await seedCompanyAndPortfolio(prisma);

    await seedCatalogFeatures(prisma);

    await seedCatalogSolutions(prisma);

    await seedAcademyAndContent(prisma);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}
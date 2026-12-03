import "dotenv/config";
import { seed } from "./seed/index";

async function main() {
  try {
    await seed();
    console.log("🌱 Database seeding completed.");
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

main();
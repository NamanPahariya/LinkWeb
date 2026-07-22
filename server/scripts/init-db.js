import { initializeDatabase } from "../src/database.js";
import { getDatabaseUrl } from "../src/env.js";

async function main() {
  getDatabaseUrl();
  await initializeDatabase();
  console.log("Database schema is ready.");
}

main().catch((error) => {
  console.error(`Database initialization failed: ${error.message}`);
  process.exitCode = 1;
});

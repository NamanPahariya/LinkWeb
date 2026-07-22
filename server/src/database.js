import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";
import { getDatabaseUrl, loadEnv } from "./env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const serverRoot = resolve(__dirname, "..");
const sqlFilePath = resolve(serverRoot, "sql", "init.sql");
const clientsByUrl = new Map();

export function getSql({ preferTestUrl = false } = {}) {
  loadEnv();

  const databaseUrl = getDatabaseUrl({ preferTestUrl });
  if (!clientsByUrl.has(databaseUrl)) {
    clientsByUrl.set(databaseUrl, neon(databaseUrl));
  }

  return clientsByUrl.get(databaseUrl);
}

export async function checkDatabaseConnection({ preferTestUrl = false } = {}) {
  const sql = getSql({ preferTestUrl });
  await sql`SELECT 1 AS ok`;
}

export async function initializeDatabase({ preferTestUrl = false } = {}) {
  const sql = getSql({ preferTestUrl });
  const fileContents = await readFile(sqlFilePath, "utf8");
  const statements = splitSqlStatements(fileContents);

  for (const statement of statements) {
    await sql.query(statement);
  }
}

export function isUniqueViolation(error) {
  return error?.code === "23505";
}

function splitSqlStatements(sqlText) {
  return sqlText
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

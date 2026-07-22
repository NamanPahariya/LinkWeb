import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const serverRoot = resolve(__dirname, "..");
const repoRoot = resolve(serverRoot, "..");
const candidateEnvPaths = [
  resolve(process.cwd(), ".env"),
  resolve(serverRoot, ".env"),
  resolve(repoRoot, ".env")
];

let envLoaded = false;

export function loadEnv() {
  if (envLoaded) {
    return;
  }

  if (process.env.VERCEL || process.env.VERCEL_URL) {
    envLoaded = true;
    return;
  }

  for (const envPath of candidateEnvPaths) {
    if (existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }

  envLoaded = true;
}

export function hasDatabaseUrl({ preferTestUrl = false } = {}) {
  loadEnv();
  return Boolean(resolveDatabaseUrl({ preferTestUrl }));
}

export function getDatabaseUrl({ preferTestUrl = false } = {}) {
  loadEnv();

  const databaseUrl = resolveDatabaseUrl({ preferTestUrl });
  if (!databaseUrl) {
    throw new Error(
      preferTestUrl
        ? "DATABASE_URL is required. Set TEST_DATABASE_URL or DATABASE_URL to run database-backed operations."
        : "DATABASE_URL is required to start the backend."
    );
  }

  return databaseUrl;
}

function resolveDatabaseUrl({ preferTestUrl }) {
  if (preferTestUrl) {
    return process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
  }

  return process.env.DATABASE_URL || "";
}

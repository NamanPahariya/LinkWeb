import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { checkDatabaseConnection, isUniqueViolation } from "./database.js";
import { getDatabaseUrl } from "./env.js";
import { addLink, deleteLinkByCode, findLinkByCode, getRecentLinks } from "./store.js";

const CODE_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CODE_LENGTH = 7;
const MAX_CODE_ATTEMPTS = 10;

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.json({ data: { status: "ok" } });
  });

  app.post("/api/shorten", asyncHandler(async (req, res) => {
    const { originalUrl } = req.body ?? {};

    if (typeof originalUrl !== "string" || originalUrl.trim() === "") {
      return res.status(400).json({ error: "originalUrl is required" });
    }

    const normalizedUrl = normalizeUrl(originalUrl);

    if (!normalizedUrl) {
      return res.status(400).json({ error: "originalUrl must be a valid http or https URL" });
    }

    const link = await createShortLink({
      originalUrl: normalizedUrl,
      baseUrl: getBaseUrl(req)
    });

    return res.status(201).json({ data: link });
  }));

  app.get("/api/links", asyncHandler(async (req, res) => {
    const links = await getRecentLinks(20, getBaseUrl(req));
    res.json({ data: links });
  }));

  app.delete("/api/links/:code", asyncHandler(async (req, res) => {
    const link = await deleteLinkByCode(req.params.code, getBaseUrl(req));

    if (!link) {
      return res.status(404).json({ error: "Short link not found" });
    }

    return res.json({ data: link });
  }));

  app.get("/:code", asyncHandler(async (req, res) => {
    const link = await findLinkByCode(req.params.code, getBaseUrl(req));

    if (!link) {
      return res.status(404).json({ error: "Short link not found" });
    }

    return res.redirect(302, link.originalUrl);
  }));

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    if (error?.type === "entity.parse.failed") {
      res.status(400).json({ error: "Request body must be valid JSON" });
      return;
    }

    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

function normalizeUrl(value) {
  try {
    const url = new URL(value.trim());

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

async function createShortLink({ originalUrl, baseUrl }) {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateCode();

    try {
      return await addLink({ originalUrl, code, baseUrl });
    } catch (error) {
      if (isUniqueViolation(error)) {
        continue;
      }

      throw error;
    }
  }

  throw new Error("Unable to generate a unique short code");
}

function generateCode() {
  let code = "";

  for (let index = 0; index < CODE_LENGTH; index += 1) {
    code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  }

  return code;
}

function getBaseUrl(req) {
  return process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export async function startServer() {
  getDatabaseUrl();
  await checkDatabaseConnection();

  const PORT = process.env.PORT ?? 3000;
  const app = createApp();

  return new Promise((resolve, reject) => {
    const server = app.listen(PORT, () => {
      console.log(`LinkWeb server listening on port ${PORT}`);
      resolve(server);
    });

    server.on("error", reject);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer().catch((error) => {
    console.error(`Failed to start server: ${error.message}`);
    process.exitCode = 1;
  });
}

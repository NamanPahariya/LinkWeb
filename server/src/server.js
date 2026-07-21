import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { addLink, deleteLinkByCode, findLinkByCode, getRecentLinks, hasCode } from "./store.js";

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

  app.post("/api/shorten", (req, res) => {
    const { originalUrl } = req.body ?? {};

    if (typeof originalUrl !== "string" || originalUrl.trim() === "") {
      return res.status(400).json({ error: "originalUrl is required" });
    }

    const normalizedUrl = normalizeUrl(originalUrl);

    if (!normalizedUrl) {
      return res.status(400).json({ error: "originalUrl must be a valid http or https URL" });
    }

    const code = generateUniqueCode();
    const link = addLink({
      originalUrl: normalizedUrl,
      code,
      baseUrl: getBaseUrl(req)
    });

    return res.status(201).json({ data: link });
  });

  app.get("/api/links", (req, res) => {
    res.json({ data: getRecentLinks() });
  });

  app.delete("/api/links/:code", (req, res) => {
    const link = deleteLinkByCode(req.params.code);

    if (!link) {
      return res.status(404).json({ error: "Short link not found" });
    }

    return res.json({ data: link });
  });

  app.get("/:code", (req, res) => {
    const link = findLinkByCode(req.params.code);

    if (!link) {
      return res.status(404).json({ error: "Short link not found" });
    }

    return res.redirect(302, link.originalUrl);
  });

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

function generateUniqueCode() {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateCode();

    if (!hasCode(code)) {
      return code;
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const PORT = process.env.PORT ?? 3000;
  const app = createApp();

  app.listen(PORT, () => {
    console.log(`LinkWeb server listening on port ${PORT}`);
  });
}

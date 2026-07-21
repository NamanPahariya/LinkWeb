import assert from "node:assert/strict";
import { describe, it } from "node:test";

const apiBaseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:3000";
const createLinkPath = process.env.CREATE_LINK_PATH ?? "/api/shorten";
const enabled = process.env.RUN_INTEGRATION_TESTS === "1";

const maybeIt = enabled ? it : it.skip;

function apiUrl(path) {
  return new URL(path, apiBaseUrl).toString();
}

async function readJson(response) {
  const contentType = response.headers.get("content-type") ?? "";
  assert.match(contentType, /application\/json/i);
  return response.json();
}

async function createShortLink(originalUrl) {
  const response = await fetch(apiUrl(createLinkPath), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: originalUrl, originalUrl }),
  });

  const body = await readJson(response);
  assert.ok(response.ok, `expected create request to succeed, got ${response.status}`);
  assert.ok("data" in body, "successful response should use a data envelope");

  const payload = body.data;
  const shortUrl = payload.shortUrl ?? payload.short_url ?? payload.url ?? payload.href;
  assert.equal(typeof shortUrl, "string", "response data should include a short URL string");

  return shortUrl;
}

describe("URL shortener API integration examples", () => {
  maybeIt("rejects invalid create-link payloads with an error envelope", async () => {
    const invalidPayloads = [
      {},
      { url: "" },
      { url: "not-a-url" },
      { url: "javascript:alert(1)" },
    ];

    for (const payload of invalidPayloads) {
      const response = await fetch(apiUrl(createLinkPath), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await readJson(response);
      assert.ok(!response.ok, `expected invalid payload to fail: ${JSON.stringify(payload)}`);
      assert.ok("error" in body, "error response should use an error envelope");
    }
  });

  maybeIt("creates a short link and redirects to the original URL", async () => {
    const originalUrl = `https://example.com/articles/intro?ref=integration-${Date.now()}`;
    const shortUrl = await createShortLink(originalUrl);

    const response = await fetch(shortUrl, { redirect: "manual" });
    assert.ok(
      response.status >= 300 && response.status < 400,
      `expected redirect status for ${shortUrl}, got ${response.status}`,
    );

    const location = response.headers.get("location");
    assert.equal(location, originalUrl);
  });

  maybeIt("returns a documented not-found shape for an unknown short path", async () => {
    const missingPath = `/missing-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const response = await fetch(apiUrl(missingPath), { redirect: "manual" });

    assert.equal(response.status, 404);

    const contentType = response.headers.get("content-type") ?? "";
    if (/application\/json/i.test(contentType)) {
      const body = await response.json();
      assert.ok("error" in body, "JSON not-found response should use an error envelope");
    }
  });
});

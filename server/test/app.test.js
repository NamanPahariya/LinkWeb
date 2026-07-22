import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import { initializeDatabase } from "../src/database.js";
import { hasDatabaseUrl } from "../src/env.js";
import { createApp } from "../src/server.js";
import { resetStore } from "../src/store.js";

const hasTestDatabase = hasDatabaseUrl({ preferTestUrl: true });
const maybeDescribe = hasTestDatabase ? describe : describe.skip;
const originalBaseUrl = process.env.BASE_URL;

let server;
let baseUrl;

before(async () => {
  if (!hasTestDatabase) {
    return;
  }

  await initializeDatabase({ preferTestUrl: true });
  const app = createApp();

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });

  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  process.env.BASE_URL = baseUrl;
});

afterEach(() => {
  if (!hasTestDatabase) {
    return;
  }

  return resetStore();
});

after(async () => {
  if (!server) {
    if (originalBaseUrl === undefined) {
      delete process.env.BASE_URL;
    } else {
      process.env.BASE_URL = originalBaseUrl;
    }
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  if (originalBaseUrl === undefined) {
    delete process.env.BASE_URL;
  } else {
    process.env.BASE_URL = originalBaseUrl;
  }
});

maybeDescribe("LinkWeb API", () => {
  it("returns health status", async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: { status: "ok" } });
  });

  it("shortens valid URLs and returns recent links", async () => {
    const shortenResponse = await fetch(`${baseUrl}/api/shorten`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ originalUrl: "https://example.com/docs?ref=test" })
    });

    assert.equal(shortenResponse.status, 201);

    const shortenBody = await shortenResponse.json();
    assert.equal(shortenBody.data.originalUrl, "https://example.com/docs?ref=test");
    assert.match(shortenBody.data.code, /^[0-9a-zA-Z]{7}$/);
    assert.equal(shortenBody.data.shortPath, `/${shortenBody.data.code}`);
    assert.equal(shortenBody.data.shortUrl, `${baseUrl}/${shortenBody.data.code}`);

    const linksResponse = await fetch(`${baseUrl}/api/links`);
    const linksBody = await linksResponse.json();

    assert.equal(linksResponse.status, 200);
    assert.equal(linksBody.data.length, 1);
    assert.equal(linksBody.data[0].code, shortenBody.data.code);
  });

  it("rejects invalid URLs", async () => {
    const response = await fetch(`${baseUrl}/api/shorten`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ originalUrl: "not a url" })
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: "originalUrl must be a valid http or https URL"
    });
  });

  it("returns JSON errors for malformed request JSON", async () => {
    const response = await fetch(`${baseUrl}/api/shorten`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{"
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Request body must be valid JSON" });
  });

  it("redirects a short code to the original URL", async () => {
    const shortenResponse = await fetch(`${baseUrl}/api/shorten`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ originalUrl: "https://openai.com/" })
    });
    const { data } = await shortenResponse.json();

    const redirectResponse = await fetch(`${baseUrl}/${data.code}`, {
      redirect: "manual"
    });

    assert.equal(redirectResponse.status, 302);
    assert.equal(redirectResponse.headers.get("location"), "https://openai.com/");
  });

  it("deletes an existing short link", async () => {
    const shortenResponse = await fetch(`${baseUrl}/api/shorten`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ originalUrl: "https://example.com/delete-me" })
    });
    const { data } = await shortenResponse.json();

    const deleteResponse = await fetch(`${baseUrl}/api/links/${data.code}`, {
      method: "DELETE"
    });
    const deleteBody = await deleteResponse.json();

    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteBody.data.code, data.code);
    assert.equal(deleteBody.data.originalUrl, "https://example.com/delete-me");

    const linksResponse = await fetch(`${baseUrl}/api/links`);
    const linksBody = await linksResponse.json();
    assert.deepEqual(linksBody.data, []);

    const redirectResponse = await fetch(`${baseUrl}/${data.code}`);
    assert.equal(redirectResponse.status, 404);
  });

  it("returns JSON errors when deleting an unknown short link", async () => {
    const response = await fetch(`${baseUrl}/api/links/missing-code`, {
      method: "DELETE"
    });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Short link not found" });
  });

  it("returns JSON errors for unknown short codes", async () => {
    const response = await fetch(`${baseUrl}/missing`);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Short link not found" });
  });
});

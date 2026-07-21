import assert from "node:assert/strict";
import { describe, it } from "node:test";

const webBaseUrl = process.env.WEB_BASE_URL ?? "http://127.0.0.1:5173";
const enabled = process.env.RUN_FRONTEND_BROWSER_TESTS === "1";
const inputName = new RegExp(process.env.FRONTEND_URL_INPUT_NAME ?? "url|link|destination", "i");
const submitName = new RegExp(process.env.FRONTEND_SUBMIT_NAME ?? "shorten|create|generate", "i");
const maybeIt = enabled ? it : it.skip;

async function loadPlaywright(t) {
  try {
    return await import("playwright");
  } catch {
    t.skip("Install Playwright to run browser interaction examples.");
    return null;
  }
}

describe("URL shortener frontend browser interaction example", () => {
  maybeIt("creates a short link through the visible form", async (t) => {
    const playwright = await loadPlaywright(t);
    if (!playwright) {
      return;
    }

    const browser = await playwright.chromium.launch();
    const page = await browser.newPage();

    try {
      await page.goto(webBaseUrl);

      const urlInput = page.getByRole("textbox", { name: inputName });
      await urlInput.fill(`https://example.com/browser-example?ref=${Date.now()}`);

      await page.getByRole("button", { name: submitName }).click();

      const generatedLink = page.getByRole("link", { name: /^https?:\/\//i }).first();
      await assert.doesNotReject(generatedLink.waitFor({ state: "visible", timeout: 5000 }));

      const href = await generatedLink.getAttribute("href");
      assert.match(href ?? "", /^https?:\/\//);
    } finally {
      await browser.close();
    }
  });
});

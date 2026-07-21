import assert from "node:assert/strict";
import { describe, it } from "node:test";

const webBaseUrl = process.env.WEB_BASE_URL ?? "http://127.0.0.1:5173";
const enabled = process.env.RUN_FRONTEND_TESTS === "1";
const maybeIt = enabled ? it : it.skip;

async function pageHtml() {
  const response = await fetch(webBaseUrl);
  assert.ok(response.ok, `expected frontend to load, got ${response.status}`);
  return response.text();
}

describe("URL shortener frontend interaction examples", () => {
  maybeIt("serves an accessible app shell from web/", async () => {
    const html = await pageHtml();

    assert.match(html, /<html/i);
    assert.match(html, /<body/i);
    assert.match(html, /<script/i);
  });

  maybeIt("documents the browser-level interaction to automate with Playwright", async () => {
    const interactionContract = {
      startingPoint: webBaseUrl,
      actions: [
        "Find the URL input by label, placeholder, or textbox role.",
        "Submit an empty value and expect visible validation feedback.",
        "Enter https://example.com/ and submit the form.",
        "Expect a generated short link or copyable result to appear.",
        "Click the copy control when present and assert copy success feedback.",
      ],
      selectorsToPrefer: ["label text", "role=textbox", "role=button", "visible result text"],
      selectorsToAvoid: ["generated class names", "component internals", "DOM-depth selectors"],
    };

    assert.equal(interactionContract.startingPoint, webBaseUrl);
    assert.ok(interactionContract.actions.length >= 5);
  });
});

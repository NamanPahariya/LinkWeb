import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getDatabaseUrl } from "../src/env.js";

const originalDatabaseUrl = process.env.DATABASE_URL;

afterEach(() => {
  if (originalDatabaseUrl === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = originalDatabaseUrl;
  }
});

describe("backend startup configuration", () => {
  it("fails fast when DATABASE_URL is missing", () => {
    process.env.DATABASE_URL = "";

    assert.throws(() => {
      getDatabaseUrl();
    }, /DATABASE_URL is required to start the backend/);
  });
});

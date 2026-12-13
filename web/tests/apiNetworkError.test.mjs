import test from "node:test";
import assert from "node:assert/strict";
import { api, ApiError, getText, NetworkError } from "../src/api.ts";

test("api.get and getText reject with NetworkError (not ApiError) when fetch rejects", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };

  try {
    await assert.rejects(
      () => api.get("/api/health"),
      (err) => err instanceof NetworkError && !(err instanceof ApiError),
    );
    await assert.rejects(
      () => getText("/api/export"),
      (err) => err instanceof NetworkError && !(err instanceof ApiError),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

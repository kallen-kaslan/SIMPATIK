import assert from "node:assert/strict";
import test from "node:test";
import config from "../next.config";

test("production responses declare defensive headers", async () => {
  const headers = await config.headers?.();
  const all = headers?.flatMap((entry) => entry.headers.map(({ key, value }) => [key.toLowerCase(), value])) ?? [];
  const values = new Map(all as [string, string][]);
  assert.equal(values.get("x-content-type-options"), "nosniff");
  assert.equal(values.get("x-frame-options"), "DENY");
  assert.equal(values.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.match(values.get("permissions-policy") ?? "", /geolocation=\(\)/);
  assert.match(values.get("content-security-policy") ?? "", /default-src 'self'/);
  assert.match(values.get("content-security-policy") ?? "", /script-src 'self' 'unsafe-inline'/);
  assert.match(values.get("content-security-policy") ?? "", /connect-src 'self'/);
  assert.doesNotMatch(values.get("content-security-policy") ?? "", /tile\.openstreetmap\.org|arcgisonline\.com/);
});

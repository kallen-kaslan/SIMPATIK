import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter, authRateLimitKey } from "../src/lib/rate-limit";

function request(headers: Record<string, string> = {}) {
  return { headers: { get: (name: string) => headers[name.toLowerCase()] ?? null } };
}

test("auth key ignores spoofed forwarded address unless trusted proxy is enabled", () => {
  assert.equal(authRateLimitKey(request({ "x-forwarded-for": "203.0.113.10" }), false), null);
  assert.equal(authRateLimitKey(request({ "x-forwarded-for": "203.0.113.10" }), true), "ip:203.0.113.10");
});

test("auth key uses first valid forwarded address and does not include account identity", () => {
  assert.equal(
    authRateLimitKey(request({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" }), true),
    "ip:203.0.113.10",
  );
  assert.equal(authRateLimitKey(request({ "x-forwarded-for": "not-an-ip" }), true), null);
});

test("reservations bound concurrent work and success refunds only its own attempt", () => {
  const limiter = new RateLimiter({ maxAttempts: 2 });
  const first = limiter.reserve("a");
  const second = limiter.reserve("a");
  assert.ok(first);
  assert.ok(second);
  assert.equal(limiter.reserve("a"), null);
  first(true);
  first(true); // settlement is idempotent
  assert.equal(limiter.attempts("a"), 1);
  second(false);
  assert.equal(limiter.attempts("a"), 1);
});

test("expired reservation cannot erase a replacement bucket", () => {
  let now = 0;
  const limiter = new RateLimiter({ windowMs: 10, now: () => now });
  const old = limiter.reserve("a");
  now = 10;
  const current = limiter.reserve("a");
  assert.ok(old);
  assert.ok(current);
  old(true);
  assert.equal(limiter.attempts("a"), 1);
});

test("account keys separate unrelated users without a trusted address", () => {
  assert.notEqual(authRateLimitKey(request(), false, "a@example.test"), authRateLimitKey(request(), false, "b@example.test"));
  assert.equal(authRateLimitKey(request(), false, " A@example.test "), "account:a@example.test");
});

test("rate limiter expires entries without evicting active limits at capacity", () => {
  let now = 0;
  const limiter = new RateLimiter({ maxEntries: 2, windowMs: 100, now: () => now });
  limiter.hit("a");
  now = 1;
  limiter.hit("b");
  now = 2;
  limiter.hit("c");
  assert.equal(limiter.has("a"), false);
  assert.equal(limiter.size, 2);
  now = 101;
  assert.equal(limiter.allowed("b"), true);
  assert.equal(limiter.size, 1);
});

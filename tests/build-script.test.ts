import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("production build does not regenerate Prisma engine while runtime may be active", () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(packageJson.scripts.build, "next build --webpack");
  assert.equal(packageJson.scripts["db:generate"], "prisma generate");
});

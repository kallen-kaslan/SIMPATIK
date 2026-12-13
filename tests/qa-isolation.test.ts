import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import * as isolation from "../qa/isolation.mjs";

const url = "postgresql://qa_admin:synthetic-only@127.0.0.1:55432/simpatik_qa?schema=public";
function fixture() {
  const base = mkdtempSync(join(tmpdir(), "qa-contract-"));
  const root = join(base, "runtime");
  mkdirSync(join(root, "prisma", "migrations"), { recursive: true });
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "node_modules"));
  writeFileSync(join(root, "package.json"), JSON.stringify({scripts:{"db:migrate":"node --import tsx scripts/deployment-runtime.ts migrate"}}));
  writeFileSync(join(root, "scripts", "deployment-runtime.ts"), "// synthetic wrapper fixture\n");
  writeFileSync(join(root, "prisma", "schema.prisma"), 'datasource db {\n provider = "postgresql"\n url = env("DATABASE_URL")\n}\n');
  const config = join(base, "qa.env");
  writeFileSync(config, `DATABASE_URL=${url}\n`);
  return {base, root, config};
}
test("QA contract rejects absent config, target mismatch and port 5432 before invoking anything", () => {
  const f = fixture();
  try {
    assert.throws(() => isolation.qaExecution(f.root, join(f.base,"missing.env")), /CONFIG/);
    for (const target of [url.replace("55432", "5432"), url.replace("simpatik_qa", "other"), url.replace("127.0.0.1", "localhost")]) {
      writeFileSync(f.config, `DATABASE_URL=${target}\n`);
      assert.throws(() => isolation.qaExecution(f.root, f.config), /TARGET/);
    }
  } finally { rmSync(f.base, {recursive:true,force:true}); }
});
test("QA contract rejects local env and alternate datasource configuration without reading credentials", () => {
  for (const name of [".env", ".env.development.local", "prisma/.env", "prisma.config.ts", ".config/prisma.ts"]) {
    const f = fixture();
    try {
      if (name.startsWith(".config/")) mkdirSync(join(f.root,".config"));
      writeFileSync(join(f.root,name), "DO_NOT_READ");
      assert.throws(() => isolation.qaExecution(f.root, f.config), /FORBIDDEN/);
    } finally { rmSync(f.base,{recursive:true,force:true}); }
  }
  const f = fixture();
  try {
    writeFileSync(join(f.root,"prisma/schema.prisma"), 'datasource db { provider = "postgresql"\n url = env("DATABASE_URL")\n directUrl = env("DIRECT_URL") }');
    assert.throws(() => isolation.qaExecution(f.root,f.config), /DATASOURCE/);
  } finally { rmSync(f.base,{recursive:true,force:true}); }
});
test("QA plan pins wrapper, schema root, cwd and sanitized env to one runtime", () => {
  const f = fixture();
  try {
    const plan = isolation.qaExecution(f.root, f.config, {
      DATABASE_URL: "forbidden-inherited", PGPASSWORD: "forbidden-inherited", NODE_OPTIONS: "--require forbidden", PRISMA_SCHEMA_ENGINE_BINARY: "forbidden", PATH: "synthetic-path", NODE_ENV: "test",
    });
    assert.equal(plan.cwd, f.root);
    assert.equal(plan.args[2], join(f.root,"scripts/deployment-runtime.ts"));
    assert.equal(plan.env.DATABASE_URL, url);
    assert.equal(plan.databaseUrl, plan.env.DATABASE_URL);
    for (const key of ["PGPASSWORD","NODE_OPTIONS","PRISMA_SCHEMA_ENGINE_BINARY"]) assert.equal(plan.env[key], undefined);
    assert.equal(plan.env.PATH,"synthetic-path");
    assert.ok(plan.args.includes("--confirm-approval"));
    writeFileSync(f.config, `DATABASE_URL=${url}\nNODE_OPTIONS=--require forbidden\n`);
    assert.throws(() => isolation.qaExecution(f.root,f.config), /CONFIG_KEY/);
  } finally { rmSync(f.base,{recursive:true,force:true}); }
});

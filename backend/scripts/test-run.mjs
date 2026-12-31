// Runs the whole end-to-end test against Supabase without touching the real tables:
// each round makes a schema of its own, starts the app on it, tests, and removes it.
//   npm run build && npm test            one round
//   TEST_RUNS=5 npm test                 five rounds
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { connect } from "./connect.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const runs = Number(process.env.TEST_RUNS) || 1;
const web = 3100;
delete process.env.DB_SCHEMA; // this connection manages the schemas, from outside them
const admin = connect();

const up = async (url) => {
  for (let i = 0; i < 90; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
};

let failed = 0;
for (let round = 1; round <= runs; round++) {
  const schema = `ls_test_${process.pid}_${round}`;
  console.log(`\n===== Round ${round} of ${runs} =====`);
  const env = { ...process.env, DB_SCHEMA: schema, APP_URL: `http://localhost:${web}`, APP_MODE: "", SMS_PROVIDER: "", COOKIE_SECURE: "" };
  const servers = [];
  try {
    await admin.unsafe(`create schema ${schema}`);
    // Never write anywhere else: stop if the connection does not honour the schema.
    const check = spawnSync(process.execPath, ["--input-type=module", "-e",
      "import { connect } from './scripts/connect.mjs'; const s = connect(); const [r] = await s`select current_schema() as n`; console.log(r.n); await s.end();"],
      { cwd: `${root}backend`, env, encoding: "utf8" });
    if (check.stdout.trim() !== schema) throw new Error("The database connection ignores the test schema, so nothing was run.");

    servers.push(spawn(process.execPath, ["src/server.ts"], { cwd: `${root}backend`, env, stdio: ["ignore", "ignore", "inherit"] }));
    servers.push(spawn(process.execPath, [`${root}node_modules/next/dist/bin/next`, "start", "-p", String(web)], { cwd: `${root}frontend`, env, stdio: ["ignore", "ignore", "inherit"] }));
    if (!(await up(`http://localhost:${web}/api/health`))) throw new Error("The app did not start.");
    const test = spawnSync(process.execPath, ["scripts/test-api.mjs"], { cwd: `${root}backend`, env, stdio: "inherit" });
    if (test.status !== 0) failed++;
  } catch (err) {
    console.error(err.message);
    failed++;
  } finally {
    for (const s of servers) {
      s.kill();
      if (s.exitCode === null) await new Promise((resolve) => s.once("exit", resolve));
    }
    await admin.unsafe(`drop schema if exists ${schema} cascade`);
  }
}
await admin.end({ timeout: 5 });
console.log(failed ? `\n${failed} of ${runs} rounds failed` : `\nAll ${runs} rounds passed`);
process.exitCode = failed ? 1 : 0;

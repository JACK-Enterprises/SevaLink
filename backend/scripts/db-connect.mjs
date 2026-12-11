// Asks for the database password (hidden), sets up the database, then saves it. Run with: npm run db:connect
import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

const file = process.argv[2] || ".env.local";
const settings = await readFile(file, "utf8").catch(() => null);
if (settings === null) {
  console.error(`${file} is missing in the backend folder. Copy .env.example to ${file} and put your database address in it.`);
  process.exit(1);
}

// Swallows what is typed, so the password never appears on screen.
const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const input = createInterface({ input: process.stdin, output: silent, terminal: Boolean(process.stdin.isTTY) });
process.stdout.write("Type your Supabase database password and press Enter (it stays hidden): ");
const password = await new Promise((resolve) => input.question("", resolve));
input.close();
process.stdout.write("\n");

if (!password || /['$\r\n]/.test(password)) {
  console.error(password ? "A password with $ or ' cannot be saved here. Change it in Supabase and try again." : "Nothing was typed.");
  process.exit(1);
}

const setup = spawnSync(process.execPath, [`--env-file=${file}`, "scripts/db-setup.mjs"], {
  env: { ...process.env, DATABASE_PASSWORD: password },
  stdio: "inherit",
});
if (setup.status !== 0) {
  console.error("Nothing was saved. Run this command again to retry.");
  process.exit(1);
}

const line = `DATABASE_PASSWORD='${password}'`;
const next = /^DATABASE_PASSWORD=.*$/m.test(settings)
  ? settings.replace(/^DATABASE_PASSWORD=.*$/m, () => line)
  : `${settings.trimEnd()}\n${line}\n`;
await writeFile(file, next);
console.log(`Password saved in ${file} (not uploaded to GitHub). Now restart the app.`);

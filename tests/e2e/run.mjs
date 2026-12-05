import "dotenv/config";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import pg from "pg";

const url = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
  throw new Error("Use local PostgreSQL for the isolated browser database.");
}

const database = `savora_e2e_${randomBytes(6).toString("hex")}`;
const admin = new pg.Client({ connectionString: url.href });
url.pathname = `/${database}`;
const env = { ...process.env, DATABASE_URL: url.href, SAVORA_E2E_DATABASE: database };

function run(command, args) {
  const child = spawnSync(command, args, { env, stdio: "inherit" });
  if (child.error) throw child.error;
  return child.status ?? 1;
}

await admin.connect();
let created = false;
try {
  await admin.query(`CREATE DATABASE "${database}"`);
  created = true;
  process.exitCode = run("npm", ["run", "db:deploy"]) ||
    run("npm", ["run", "db:seed"]) || run("npx", ["playwright", "test", ...process.argv.slice(2)]);
} finally {
  try {
    if (created) await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`);
  } finally {
    await admin.end();
  }
}

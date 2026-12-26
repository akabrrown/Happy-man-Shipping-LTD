// Applies SQL migrations to the linked Neon branch.
// Usage: node packages/database/scripts/migrate-neon.mjs [--dry-run]
// Neon Managed Auth branches use their managed user table and Data API roles.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, "..");
const repoRoot = resolve(pkgRoot, "..", "..");
const dryRun = process.argv.includes("--dry-run");

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const vars = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    vars[match[1]] = value;
  }
  return vars;
}

const fileEnv = loadEnvFile(join(repoRoot, ".env.local"));
const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? fileEnv.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? fileEnv.DATABASE_URL;
const branchLabel = process.env.NEON_BRANCH ?? fileEnv.NEON_BRANCH ?? "unknown";
const managedAuth = process.env.NEON_AUTH_MODE === "managed" || branchLabel === "production";

if (!connectionString) {
  console.error("No DATABASE_URL_UNPOOLED found. Run `neon checkout <branch>` to populate .env.local.");
  process.exit(1);
}

const host = new URL(connectionString).hostname;
if (!host.endsWith(".neon.tech")) {
  console.error(`Refusing to run: host "${host}" is not a Neon endpoint.`);
  process.exit(1);
}

const versionedMigrations = readdirSync(join(pkgRoot, "migrations"))
  .filter((name) => /^\d{4}_.+\.sql$/.test(name))
  .sort()
  .filter((name) => !managedAuth || name !== "0003_customer_portal_auth.sql")
  .map((name) => join(pkgRoot, "migrations", name));

const migrations = [
  join(
    pkgRoot,
    "neon",
    managedAuth ? "managed-auth/0000_neon_auth_compat.sql" : "0000_supabase_compat.sql",
  ),
  ...versionedMigrations,
  ...(managedAuth ? [join(pkgRoot, "neon", "managed-auth/0003_customer_portal_auth.sql")] : []),
];

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: true } });

async function main() {
  await client.connect();
  console.log(`Connected to Neon branch "${branchLabel}" (${host.split(".")[0]})`);

  await client.query(`
    create schema if not exists hms_meta;
    create table if not exists hms_meta.applied_migrations (
      name text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    );
  `);

  const { rows } = await client.query("select name, checksum from hms_meta.applied_migrations");
  const applied = new Map(rows.map((r) => [r.name, r.checksum]));

  for (const file of migrations) {
    const name = file.slice(pkgRoot.length + 1).replace(/\\/g, "/");
    let sql = readFileSync(file, "utf8");
    if (managedAuth && name === "migrations/0001_initial_schema.sql") {
      // Neon Managed Auth owns its user table. Keep the shared application schema
      // while pointing its profile foreign key at that table and using the Data API role.
      sql = sql
        .replace("references auth.users(id)", 'references neon_auth."user"(id)')
        .replace(/\banon\b/g, "anonymous");
    }
    const checksum = createHash("sha256").update(sql).digest("hex");

    if (applied.has(name)) {
      if (applied.get(name) !== checksum) {
        console.warn(`! ${name} changed after it was applied. Write a new migration instead of editing it.`);
      } else {
        console.log(`= ${name} already applied`);
      }
      continue;
    }

    if (dryRun) {
      console.log(`~ ${name} pending`);
      continue;
    }

    const started = Date.now();
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into hms_meta.applied_migrations (name, checksum) values ($1, $2)", [name, checksum]);
      await client.query("commit");
      console.log(`+ ${name} applied in ${Date.now() - started}ms`);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      const pgError = /** @type {{ message?: string; position?: string; where?: string }} */ (error);
      console.error(`x ${name} failed and was rolled back: ${pgError.message ?? error}`);
      if (pgError.position) {
        const pos = Number(pgError.position);
        const line = sql.slice(0, pos).split("\n").length;
        console.error(`  at line ${line}: ${sql.split("\n")[line - 1]?.trim()}`);
      }
      if (pgError.where) console.error(`  context: ${pgError.where}`);
      process.exitCode = 1;
      return;
    }
  }
}

main()
  .catch((error) => {
    console.error(`Migration runner error: ${error.message ?? error}`);
    process.exitCode = 1;
  })
  .finally(() => client.end());

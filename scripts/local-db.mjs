/**
 * Initialize the local Cloudflare D1 database for Windows/portable preview.
 * Applies pending drizzle migrations and optionally imports a LiveDB backup
 * when the local database is empty (never overwrites existing local rows).
 */
import { spawnSync } from "node:child_process";
import {
  accessSync,
  constants,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { configureToolEnvironment } from "./tool-environment.mjs";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
configureToolEnvironment(projectRoot);

const DATABASE_ID = "00000000-0000-4000-8000-000000000000";
const DATABASE_NAME = "site-creator-d1";
const BINDING = "DB";
const persistTo = path.join(projectRoot, ".wrangler", "state");
const runtimeRoot = path.join(projectRoot, ".sites-runtime");
const wranglerConfigPath = path.join(runtimeRoot, "wrangler.local.json");
const migrationMarker = path.join(runtimeRoot, "local-db-ready.json");

function log(message) {
  console.log(`[local-db] ${message}`);
}

function fail(message) {
  console.error(`[local-db] ${message}`);
  process.exit(1);
}

function ensureWritable(dir) {
  mkdirSync(dir, { recursive: true });
}

function writeWranglerConfig() {
  ensureWritable(runtimeRoot);
  const config = {
    name: "letsgo-local",
    compatibility_date: "2026-05-15",
    compatibility_flags: ["nodejs_compat"],
    d1_databases: [
      {
        binding: BINDING,
        database_name: DATABASE_NAME,
        database_id: DATABASE_ID,
      },
    ],
  };
  writeFileSync(wranglerConfigPath, `${JSON.stringify(config, null, 2)}\n`);
  return wranglerConfigPath;
}

function wrangler(args, { allowFailure = false } = {}) {
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      pathToFileURL(path.join(projectRoot, "scripts", "sites-env.mjs")).href,
      path.join(projectRoot, "node_modules", "wrangler", "bin", "wrangler.js"),
      ...args,
    ],
    {
      cwd: projectRoot,
      encoding: "utf8",
      env: process.env,
    },
  );
  if (result.error) throw result.error;
  if (!allowFailure && result.status !== 0) {
    const detail = [result.stderr, result.stdout].filter(Boolean).join("\n").trim();
    fail(`wrangler ${args.join(" ")} failed${detail ? `:\n${detail}` : ""}`);
  }
  return result;
}

function d1Execute(filePath) {
  return wrangler([
    "d1",
    "execute",
    BINDING,
    "--local",
    "--config",
    wranglerConfigPath,
    "--persist-to",
    persistTo,
    "--file",
    filePath,
  ]);
}

function d1Command(sql) {
  const result = wrangler(
    [
      "d1",
      "execute",
      BINDING,
      "--local",
      "--config",
      wranglerConfigPath,
      "--persist-to",
      persistTo,
      "--command",
      sql,
      "--json",
    ],
    { allowFailure: true },
  );
  return result;
}

function migrationFiles() {
  const drizzleDir = path.join(projectRoot, "drizzle");
  if (!existsSync(drizzleDir)) return [];
  return readdirSync(drizzleDir)
    .filter((name) => /^\d+_.+\.sql$/i.test(name))
    .sort()
    .map((name) => path.join(drizzleDir, name));
}

function appliedMigrations() {
  if (!existsSync(migrationMarker)) return new Set();
  try {
    const data = JSON.parse(readFileSync(migrationMarker, "utf8"));
    return new Set(Array.isArray(data.migrations) ? data.migrations : []);
  } catch {
    return new Set();
  }
}

function saveApplied(migrations) {
  writeFileSync(
    migrationMarker,
    `${JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        migrations: [...migrations],
        database: DATABASE_NAME,
      },
      null,
      2,
    )}\n`,
  );
}

function tableExists() {
  const result = d1Command(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='records';",
  );
  if (result.status !== 0) return false;
  try {
    const parsed = JSON.parse(result.stdout || "[]");
    const rows = parsed?.[0]?.results ?? parsed?.results ?? [];
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return /records/i.test(result.stdout || "");
  }
}

function localRecordCount() {
  const result = d1Command("SELECT COUNT(*) AS n FROM records;");
  if (result.status !== 0) return 0;
  try {
    const parsed = JSON.parse(result.stdout || "[]");
    const rows = parsed?.[0]?.results ?? parsed?.results ?? [];
    return Number(rows?.[0]?.n ?? rows?.[0]?.["COUNT(*)"] ?? 0) || 0;
  } catch {
    const match = String(result.stdout || "").match(/\b(\d+)\b/);
    return match ? Number(match[1]) : 0;
  }
}

function findLiveDbZip() {
  const candidates = [
    path.join(projectRoot, "local-data"),
    path.join(projectRoot, ".."),
    path.join(projectRoot, "..", ".."),
    path.dirname(projectRoot),
  ];
  const envPath = process.env.LETSGO_LIVEDB_ZIP;
  if (envPath && existsSync(envPath)) return envPath;

  for (const dir of candidates) {
    if (!existsSync(dir)) continue;
    const zips = readdirSync(dir)
      .filter((name) => /^LetsGo-LiveDB-.*\.zip$/i.test(name))
      .sort()
      .reverse();
    if (zips[0]) return path.join(dir, zips[0]);
  }
  return null;
}

function validateLiveDbSql(sqlText) {
  if (!/CREATE TABLE\s+[`"]?records[`"]?/i.test(sqlText)) {
    return "missing records table definition";
  }
  if (!/INSERT INTO\s+[`"]?records[`"]?/i.test(sqlText)) {
    return "missing records inserts";
  }
  return null;
}

function prepareImportSql(sqlText) {
  // Keep inserts only — schema already applied by drizzle migrations.
  const lines = sqlText.split(/\r?\n/);
  const kept = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^BEGIN\s+TRANSACTION/i.test(trimmed)) continue;
    if (/^COMMIT/i.test(trimmed)) continue;
    if (/^CREATE\s+TABLE/i.test(trimmed)) continue;
    if (/^INSERT\s+INTO/i.test(trimmed)) {
      // Prefer ignore so a partial prior import cannot wipe or collide.
      kept.push(line.replace(/^INSERT\s+INTO/i, "INSERT OR IGNORE INTO"));
      continue;
    }
  }
  if (!kept.length) fail("LiveDB SQL contained no insert rows to import.");
  return `BEGIN TRANSACTION;\n${kept.join("\n")}\nCOMMIT;\n`;
}

function extractZip(zipPath, destDir) {
  ensureWritable(destDir);
  const result = spawnSync(
    "tar",
    ["-xf", zipPath, "-C", destDir],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    // Fallback to PowerShell Expand-Archive on Windows.
    const ps = spawnSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`,
      ],
      { encoding: "utf8" },
    );
    if (ps.status !== 0) {
      fail(
        `Could not extract LiveDB zip:\n${result.stderr || ""}\n${ps.stderr || ""}`,
      );
    }
  }
}

function findExtractedSql(rootDir) {
  const stack = [rootDir];
  while (stack.length) {
    const dir = stack.pop();
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, name.name);
      if (name.isDirectory()) stack.push(full);
      else if (name.isFile() && name.name.toLowerCase() === "records.sql") {
        return full;
      }
    }
  }
  return null;
}

function maybeImportLiveDb() {
  const count = localRecordCount();
  if (count > 0) {
    log(`Local database already has ${count} record(s); skipping LiveDB import.`);
    return;
  }

  const zipPath = findLiveDbZip();
  if (!zipPath) {
    log("No LetsGo-LiveDB-*.zip found nearby; continuing with empty local DB + seed data.");
    return;
  }

  log(`Found LiveDB backup: ${zipPath}`);
  const scratch = mkdtempSync(path.join(tmpdir(), "letsgo-livedb-"));
  try {
    extractZip(zipPath, scratch);
    const sqlPath = findExtractedSql(scratch);
    if (!sqlPath) fail("LiveDB zip did not contain records.sql.");
    const sqlText = readFileSync(sqlPath, "utf8");
    const invalid = validateLiveDbSql(sqlText);
    if (invalid) fail(`LiveDB backup failed validation: ${invalid}`);

    const importSql = prepareImportSql(sqlText);
    const importFile = path.join(scratch, "import-records.sql");
    writeFileSync(importFile, importSql);
    log("Importing LiveDB records into empty local D1…");
    d1Execute(importFile);
    log(`Import complete (${localRecordCount()} local record(s)).`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function ensureDependencies() {
  try {
    accessSync(path.join(projectRoot, "node_modules", "wrangler"), constants.F_OK);
  } catch {
    fail("Dependencies missing. Run npm install (or npm run install:ci) first.");
  }
}

export function setupLocalDatabase() {
  ensureDependencies();
  ensureWritable(persistTo);
  writeWranglerConfig();

  const applied = appliedMigrations();
  const files = migrationFiles();
  if (!files.length) fail("No drizzle/*.sql migrations found.");

  // Ensure schema exists even if marker was lost.
  if (!tableExists()) {
    for (const file of files) {
      const name = path.basename(file);
      log(`Applying migration ${name}…`);
      d1Execute(file);
      applied.add(name);
    }
    saveApplied(applied);
  } else {
    for (const file of files) {
      const name = path.basename(file);
      if (applied.has(name)) continue;
      log(`Applying pending migration ${name}…`);
      // CREATE TABLE IF NOT EXISTS style safety: ignore already-applied schema.
      const sql = readFileSync(file, "utf8");
      if (/CREATE TABLE\s+[`"]?records[`"]?/i.test(sql) && tableExists()) {
        log(`Skipping ${name}; records table already present.`);
        applied.add(name);
        continue;
      }
      d1Execute(file);
      applied.add(name);
    }
    saveApplied(applied);
    log("Local migrations are up to date.");
  }

  maybeImportLiveDb();
  log(`Local D1 ready at ${persistTo}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  setupLocalDatabase();
}

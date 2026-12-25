// Gets the project ready to run. "npm run dev" runs it first, and it only adds what is missing.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const [major, minor] = process.versions.node.split(".").map(Number);
if (!((major === 22 && minor >= 18) || (major === 24 && minor >= 11) || major >= 26))
  stop(`Prisma 8 doesn't run on Node.js ${process.versions.node}. Install the LTS version from https://nodejs.org, open a new terminal and try again.`);

// npm writes its own copy of the lock file at the end, so the two only match after a complete install.
function installed() {
  try {
    const packages = (file) => JSON.parse(readFileSync(file, "utf8")).packages;
    const wanted = packages("package-lock.json"), found = packages("node_modules/.package-lock.json");
    return Object.keys({ ...wanted[""].dependencies, ...wanted[""].devDependencies }).every(
      (name) => wanted[`node_modules/${name}`].version === found[`node_modules/${name}`]?.version,
    );
  } catch {
    return false;
  }
}
if (!installed()) stop("The packages are not fully installed. Run this first: npm ci");

const { parse } = await import("dotenv");
const { Client } = await import("pg");
const { DATABASE_NAME, givenDatabaseUrl } = await import("../lib/database-url.mjs");

// 1. Settings. A value that is already in .env never changes.
const raw = existsSync(".env") ? readFileSync(".env", "utf8") : "";
const current = parse(raw);
const secret = () => randomBytes(32).toString("hex");
const added = [
  ...Object.entries({ NEXTAUTH_SECRET: secret(), ENCRYPTION_KEY: secret() }).filter(([k]) => !current[k]),
  // These can be left empty on purpose.
  ...Object.entries({
    NEXTAUTH_URL: "http://localhost:3000",
    DEMO_FILING_DATE: "2026-07-15",
    LANGSMITH_HIDE_INPUTS: "true",
    LANGSMITH_HIDE_OUTPUTS: "true",
  }).filter(([k]) => !(k in current)),
];
if (added.length) {
  const lines = added.map(([k, v]) => `${k}=${v}\n`).join("");
  appendFileSync(".env", (raw && !raw.endsWith("\n") ? "\n" : "") + lines);
  console.log(`Added to .env: ${added.map(([k]) => k).join(", ")}`);
}
if (!current.GROQ_API_KEY && current.DEMO_READER !== "true")
  console.log("GROQ_API_KEY is not in .env. Without it, only the sample documents can be read, with DEMO_READER=true.");

// 2. The database. The one in DATABASE_URL is only used to reach the server, and is not changed.
process.env.DATABASE_URL ||= current.DATABASE_URL ?? "";
if (!process.env.DATABASE_URL) stop("Add DATABASE_URL to .env. Neon shows it under Connect.");
if (!URL.canParse(process.env.DATABASE_URL)) stop("DATABASE_URL in .env is not a valid address. Copy it again from Neon.");
const client = new Client({ connectionString: givenDatabaseUrl(), connectionTimeoutMillis: 30_000 });
try {
  await client.connect();
  const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [DATABASE_NAME]);
  if (!rowCount) {
    await client.query(`CREATE DATABASE "${DATABASE_NAME}"`);
    console.log(`Created the database "${DATABASE_NAME}".`);
  }
} catch (error) {
  if (error.code === "42501")
    stop(`This database user may not create databases. Create one named "${DATABASE_NAME}" in the Neon console, then try again.`);
  stop(`Could not use the database in DATABASE_URL: ${error.message || error.code}`);
} finally {
  await client.end().catch(() => {});
}

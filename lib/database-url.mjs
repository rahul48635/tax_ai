// Plain JavaScript, because the setup script and the Prisma config use it as well as the app.

/** Tax AI keeps its tables in a database of its own, on the server that DATABASE_URL points to. */
export const DATABASE_NAME = "taxai";

/** The database in DATABASE_URL, through the server's direct address. */
export function givenDatabaseUrl() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See env.example.");
  const url = new URL(process.env.DATABASE_URL);
  // Neon's pooled address is the direct one plus "-pooler". Migrations need the direct one.
  url.hostname = url.hostname.replace("-pooler.", ".");
  // The driver already treats "require" as "verify-full". Saying so avoids a warning.
  if (url.searchParams.get("sslmode") === "require") url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}

/** Tax AI's own database, on the same server. */
export function databaseUrl() {
  const url = new URL(givenDatabaseUrl());
  url.pathname = `/${DATABASE_NAME}`;
  return url.toString();
}

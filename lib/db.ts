import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "@/src/prisma/contract.d";
import contractJson from "@/src/prisma/contract.json" with { type: "json" };
import { databaseUrl } from "./database-url.mjs";

const connect = () =>
  postgres({ contract: contractFromJson<Contract>(contractJson), url: databaseUrl() });

// `next dev` reloads this file on every edit. Keeping one client saves opening new connections each time.
const store = globalThis as typeof globalThis & { taxaiDb?: ReturnType<typeof connect> };

export const db = () => (store.taxaiDb ??= connect());

/** Whether the database refused a change because of this unique rule in contract.prisma. */
export function breaksRule(error: unknown, name: string) {
  const { sqlState, constraint } = (error ?? {}) as { sqlState?: string; constraint?: string };
  return sqlState === "23505" && Boolean(constraint?.startsWith(`${name}_`)); // Prisma adds a hash to the name
}

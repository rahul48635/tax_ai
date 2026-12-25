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

import "dotenv/config";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";
import { databaseUrl } from "./lib/database-url.mjs";

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./src/prisma/contract.prisma",
    // Only the commands that reach the database need an address.
    db: { connection: process.env.DATABASE_URL ? databaseUrl() : undefined },
  }),
  skills: { check: false },
});

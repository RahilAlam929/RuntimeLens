import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/app/generated/prisma/client";
import path from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

const databasePath = databaseUrl.startsWith("file:")
  ? path.resolve(process.cwd(), databaseUrl.slice(5))
  : databaseUrl;

const adapter = new PrismaBetterSqlite3({
  url: databasePath,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

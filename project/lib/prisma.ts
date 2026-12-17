// One Prisma Client for the whole app. In npm run dev, each hot reload runs this
// module again: without globalThis, every reload would open a new connection pool.
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// P2025: no row matches the where of an update or a delete.
// P2003: a foreign key points to no row. P2002: a unique index refused the row.
export function hasCode(err: unknown, code: "P2025" | "P2003" | "P2002"): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

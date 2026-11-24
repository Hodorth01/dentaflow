import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { cache } from "react";

export function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 1 }),
  });
}

// One Prisma Client per request. Cloudflare Workers reuse JS isolates across
// requests, so a long-lived client would keep stale TCP connections around and
// fail intermittently. `cache` scopes the client to the current request.
export const getPrisma = cache(createPrismaClient);

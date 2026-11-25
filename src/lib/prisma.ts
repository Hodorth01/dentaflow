import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";

type HyperdriveEnv = { HYPERDRIVE?: { connectionString?: string } };

function resolveConnectionString(): string {
  try {
    // On Cloudflare Workers, connect through Hyperdrive (pooled at the edge).
    const { env } = getCloudflareContext();
    const hyperdrive = (env as HyperdriveEnv).HYPERDRIVE;
    if (hyperdrive?.connectionString) return hyperdrive.connectionString;
  } catch {
    // Not on Cloudflare (next dev / Vitest): fall back to the direct URL.
  }

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return url;
}

export function createPrismaClient(connectionString?: string): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: connectionString ?? resolveConnectionString(),
      // Hyperdrive already pools connections; one connection per request is the
      // recommended setup on Workers.
      max: 1,
    }),
  });
}

/**
 * One Prisma Client per request. Cloudflare Workers must not reuse a database
 * connection across request I/O contexts, so we scope the client (and its single
 * pooled connection) to the current request with React's `cache`.
 */
export const getPrisma = cache(createPrismaClient);

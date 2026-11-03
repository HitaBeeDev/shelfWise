/**
 * Is this database URL safe to wipe? Only the local Docker Postgres counts: localhost,
 * 127.0.0.1, ::1, or `postgres` (its name inside Compose). Neon, or any other host, is
 * never local, so `pnpm db:reset` can't drop a real database by accident.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "postgres"]);

export function isLocalDatabaseUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return /^postgres(?:ql)?:$/.test(protocol) && LOCAL_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

/** The URL Prisma's CLI uses (prisma.config.ts): the direct one when set. */
export function cliDatabaseUrl(env: NodeJS.ProcessEnv): string | undefined {
  return env.DIRECT_DATABASE_URL || env.DATABASE_URL;
}

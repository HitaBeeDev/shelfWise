import { PrismaPg } from "@prisma/adapter-pg";

/**
 * The Postgres driver adapter for every Prisma client (API, worker, seed).
 *
 * ★ Session time zone pinned to UTC. Prisma's pg adapter sends a `Date` as a UTC clock
 * time without its offset, and Postgres reads such a value in the session's time zone. On
 * a server whose default isn't UTC (a local Homebrew Postgres runs in Europe/Berlin)
 * every `timestamptz` Prisma wrote was stored an hour off: Prisma read its own values
 * back consistently, but SQL (`now()`, the admin's queries, psql) saw the wrong instant.
 * With UTC the stored instant is the real one on any server.
 */
export function postgresAdapter(connectionString: string | undefined): PrismaPg {
  return new PrismaPg({ connectionString, options: "-c TimeZone=UTC" });
}

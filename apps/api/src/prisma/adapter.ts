import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Pins the session time zone to UTC. Prisma's pg adapter sends a `Date` as a UTC clock
 * time without its offset, which Postgres reads in the session's time zone, so on a server
 * that isn't UTC every `timestamptz` was stored an hour off. Prisma read its own values
 * back consistently, but plain SQL saw the wrong instant.
 */
export function postgresAdapter(connectionString: string | undefined): PrismaPg {
  return new PrismaPg({ connectionString, options: "-c TimeZone=UTC" });
}

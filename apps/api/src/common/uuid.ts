const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lets a malformed id 404 without reaching Postgres, which would answer with a 500. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

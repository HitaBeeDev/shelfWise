const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether a path id can be a row id. Anything else is a 404 without asking Postgres (which would reject it with a 500). */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

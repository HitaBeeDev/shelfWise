/** `@db.Date` comes back as UTC midnight. */
export const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export const toDate = (d: string | null | undefined) =>
  d === undefined ? undefined : d === null ? null : new Date(`${d}T00:00:00Z`);

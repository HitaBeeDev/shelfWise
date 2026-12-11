export const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const fmt = (d: string) => day.format(new Date(`${d}T00:00:00Z`));

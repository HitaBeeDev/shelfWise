export const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const formatDate = (iso: string) => dateOnly.format(new Date(iso));

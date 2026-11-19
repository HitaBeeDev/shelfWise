import type { CollectionKind } from "@shelfwise/shared";

export const COLLECTION_KIND_ADMIN: Record<CollectionKind, string> = {
  STAFF_PICKS: "Staff picks",
  SEASONAL: "Seasonal",
  BOOK_CLUB: "Book club",
};

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const fmt = (d: string) => day.format(new Date(`${d}T00:00:00Z`));

/** "Always", "From 1 Dec 2026", "Until 28 Feb 2027", "1 Dec 2026 – 28 Feb 2027". */
export function dateWindow(startsOn: string | null, endsOn: string | null): string {
  if (startsOn && endsOn) return `${fmt(startsOn)} – ${fmt(endsOn)}`;
  if (startsOn) return `From ${fmt(startsOn)}`;
  if (endsOn) return `Until ${fmt(endsOn)}`;
  return "Always";
}

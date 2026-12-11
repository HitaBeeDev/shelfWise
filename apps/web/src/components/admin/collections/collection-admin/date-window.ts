import { fmt } from "./fmt";

/** "Always", "From 1 Dec 2026", "Until 28 Feb 2027", "1 Dec 2026 – 28 Feb 2027". */
export function dateWindow(startsOn: string | null, endsOn: string | null): string {
  if (startsOn && endsOn) return `${fmt(startsOn)} – ${fmt(endsOn)}`;
  if (startsOn) return `From ${fmt(startsOn)}`;
  if (endsOn) return `Until ${fmt(endsOn)}`;
  return "Always";
}

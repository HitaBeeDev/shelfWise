import type { Locale } from "@/i18n/config/config.types";

/** "1", "1–3", "1–3 and 5", "1, 3 and 6–7": volume numbers for a sentence. */
export function formatVolumeNumbers(positions: readonly number[], lang: Locale = "en"): string {
  const sorted = [...new Set(positions)].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j++;
    runs.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]));
    i = j + 1;
  }
  if (runs.length <= 1) return runs[0] ?? "";
  return `${runs.slice(0, -1).join(", ")} ${lang === "de" ? "und" : "and"} ${runs.at(-1)}`;
}

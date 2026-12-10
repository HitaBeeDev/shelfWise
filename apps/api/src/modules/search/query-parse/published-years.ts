import { type QueryScanner, rx, YEAR } from "./query-scanner.js";

/** Year ranges and decades first: "zwischen 2000 und 2010" must not become a price. */
export function takePublishedYears(s: QueryScanner): void {
  const yearRange = s.take(
    rx(
      String.raw`\b(?:published |erschienen )?(?:between|zwischen|von|from)\s+${YEAR}\s*(?:and|und|bis|to|-|–)\s*${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
    ),
  );
  if (yearRange) {
    const [a, b] = [Number(yearRange[1]), Number(yearRange[2])].sort((x, y) => x - y);
    s.hard.publishedYearMin = a;
    s.hard.publishedYearMax = b;
    s.chip("year", `Published ${a}–${b}`);
  } else {
    const decade = s.take(
      rx(
        String.raw`\b(?:(?:from|in) the |the |aus den |in den |der )?((?:19|20)?\d)0(?:'?s|er(?:n|jahren?)?)\b`,
      ),
    );
    if (decade?.[1]) {
      const digits = decade[1];
      const start =
        digits.length === 3
          ? Number(digits) * 10
          : (Number(digits) <= 1 ? 2000 : 1900) + Number(digits) * 10;
      s.hard.publishedYearMin = start;
      s.hard.publishedYearMax = start + 9;
      s.chip("year", `${start}s`);
    } else {
      const after = s.take(
        rx(
          String.raw`\b(?:published after|after|newer than|erschienen nach|nach|neuer als)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
        ),
      );
      const since =
        !after &&
        s.take(
          rx(
            String.raw`\b(?:published since|since|from|seit|ab)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
          ),
        );
      const before = s.take(
        rx(
          String.raw`\b(?:published before|before|older than|erschienen vor|vor|älter als)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
        ),
      );
      const inYear =
        !after &&
        !since &&
        !before &&
        s.take(rx(String.raw`\b(?:published in|erschienen)\s+${YEAR}\b`));
      if (after) s.hard.publishedYearMin = Number(after[1]) + 1;
      if (since) s.hard.publishedYearMin = Number(since[1]);
      if (before) s.hard.publishedYearMax = Number(before[1]) - 1;
      if (inYear) s.hard.publishedYearMin = s.hard.publishedYearMax = Number(inYear[1]);
      const { publishedYearMin: min, publishedYearMax: max } = s.hard;
      if (min !== undefined && max !== undefined) {
        s.chip("year", min === max ? `Published in ${min}` : `Published ${min}–${max}`);
      } else if (min !== undefined) {
        s.chip("year", `Published ${since ? "since" : "after"} ${since ? min : min - 1}`);
      } else if (max !== undefined) {
        s.chip("year", `Published before ${max + 1}`);
      }
    }
  }
}

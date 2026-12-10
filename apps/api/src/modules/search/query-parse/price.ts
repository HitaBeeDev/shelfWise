import { CUR, euro, NUM, PAGES, type QueryScanner, rx, toCents } from "./query-scanner.js";

export const CHEAP_MAX_CENTS = 1200;
/** A bare number ("under 15") only counts as euros up to this. */
const BARE_PRICE_MAX = 500;

/**
 * "under €12" excludes a €12.00 book; "up to", "bis" and "höchstens" include it. Strict
 * limits are stored one cent lower so the filter stays a plain `price_cents <= max`.
 */
const STRICT_PRICE_MAX =
  /^(?:under|below|less than|cheaper than|unter|weniger als|billiger als)\b/i;
const PRICE_MAX_WORDS = String.raw`under|below|less than|cheaper than|up to|at most|max(?:imum|\.)?|no more than|unter|bis|höchstens|maximal|weniger als|billiger als|nicht mehr als`;
const PRICE_MIN_WORDS = String.raw`over|above|more than|at least|from|starting at|über|ueber|ab|mindestens|mehr als`;

/**
 * A range, then a maximum, then a minimum. A bare number counts as euros only after a
 * price word and up to BARE_PRICE_MAX ("less than 15"); with € or Euro, always.
 */
export function takePrice(s: QueryScanner): void {
  const notPagesOrYear = String.raw`(?!\s*(?:${PAGES}|\d))`;
  const range =
    s.take(
      rx(
        String.raw`\b(?:between|zwischen|von|from)?\s*€?\s*${NUM}\s*${CUR}?\s*(?:and|und|bis|to|-|–)\s*€?\s*${NUM}\s*${CUR}`,
      ),
    ) ??
    // "€10–20", "€10 to €20": the euro sign comes first.
    s.take(rx(String.raw`€\s*${NUM}\s*(?:and|und|bis|to|-|–)\s*€?\s*${NUM}\b`)) ??
    s.take(
      rx(
        String.raw`\b(?:between|zwischen)\s*€?\s*${NUM}\s*(?:and|und|-|–)\s*€?\s*${NUM}\b${notPagesOrYear}`,
      ),
    );
  if (range?.[1] && range[2]) {
    const [min, max] = [toCents(range[1]), toCents(range[2])].sort((a, b) => a - b);
    s.hard.priceMinCents = min;
    s.hard.priceMaxCents = max;
    s.chip("price", `${euro(min!)}–${euro(max!)}`);
  } else {
    // A bare number: not after "kids"/"Kinder" or before "years" (an age), and small
    // enough to be euros. Checked before anything is removed from `rest`.
    const bare = rx(
      String.raw`(?<!(?:kids|children|kinder|teens|ages?|alter|leser)\s+)\b(?:${PRICE_MAX_WORDS})\s*${NUM}\b${notPagesOrYear}(?!\s*(?:years?|jahren?|year[- ]olds?|jährige))`,
    );
    const bareMatch = bare.exec(s.rest);
    const max =
      s.take(rx(String.raw`\b(?:${PRICE_MAX_WORDS})\s*(?:€\s*${NUM}|${NUM}\s*${CUR})`)) ??
      (bareMatch && Number(bareMatch[1]!.replace(",", ".")) <= BARE_PRICE_MAX
        ? s.take(bare)
        : null);
    const maxValue = max?.[1] ?? max?.[2];
    if (max && maxValue) {
      const cents = toCents(maxValue);
      const strict = STRICT_PRICE_MAX.test(max[0].trim());
      s.hard.priceMaxCents = strict ? cents - 1 : cents;
      s.chip("price", `${strict ? "Under" : "Up to"} ${euro(cents)}`);
    }
    const min = s.take(rx(String.raw`\b(?:${PRICE_MIN_WORDS})\s*(?:€\s*${NUM}|${NUM}\s*${CUR})`));
    const minValue = min?.[1] ?? min?.[2];
    if (minValue) {
      s.hard.priceMinCents = toCents(minValue);
      s.chip("price", `Over ${euro(s.hard.priceMinCents)}`);
    }
    // A price with no direction ("Krimi 15 Euro", "fantasy for 15€") is a budget: a maximum.
    if (s.hard.priceMaxCents === undefined && s.hard.priceMinCents === undefined) {
      const budget = s.take(
        rx(
          String.raw`(?:\b(?:for|für|around|about|um|etwa|ca\.?)\s*)?(?:€\s*${NUM}|${NUM}\s*${CUR})`,
        ),
      );
      const budgetValue = budget?.[1] ?? budget?.[2];
      if (budgetValue) {
        // A budget includes its amount: "a Krimi for 15 €" may cost exactly €15.
        s.hard.priceMaxCents = toCents(budgetValue);
        s.chip("price", `Up to ${euro(s.hard.priceMaxCents)}`);
      }
    }
  }
  if (
    s.take(
      rx(
        String.raw`\b(?:cheap|inexpensive|affordable|budget|günstige?[nrs]?|billige?[nrs]?|preiswerte?[nrs]?)\b`,
      ),
    )
  ) {
    if (s.hard.priceMaxCents === undefined) {
      s.hard.priceMaxCents = CHEAP_MAX_CENTS;
      s.chip("price", `Under ${euro(CHEAP_MAX_CENTS)}`);
    }
  }
}

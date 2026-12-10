/**
 * search_vector uses Postgres's 'simple' config (no stop words, so English and German are
 * treated alike), so the query drops them itself. Both languages need full lists: most
 * descriptions are German, so a stray "seine" matches half the catalog
 * (`pnpm search:multilingual`). "war" stays: as German "was" it's in nearly every description.
 */
const STOP_WORDS = new Set(
  [
    "a an the and or but of in on at to for with from by about into over set some any this that these those",
    "is are was be it its as has have had do does did will would can could not no all one more most very also",
    "than then there here just only out up so if he she we you they him her his their them our my me your",
    "who whom which what when where why how",
    "der die das den dem des ein eine einen einem einer und oder aber von vom zu zum zur mit für im am auf",
    "aus bei über um ist sind war es sein seine seinen seinem seiner ihr ihre ihren ihrem ihrer sich nicht",
    "kein keine auch als wie nach noch sehr wird werden wurde hat haben hatte er sie wir man wer was wo",
    "wann warum alle alles mehr nur schon dann doch wenn dass da bis durch gegen ohne unter",
    "book books novel novels buch bücher buches roman romane",
    // The publisher is in the tsvector, so "Goldmann Verlag" would otherwise match every
    // book whose publisher ends in "Verlag".
    "verlag verlage verlags verlagsgesellschaft publisher publishers publishing",
  ]
    .join(" ")
    .split(" "),
);

/**
 * OR-ed prefix terms ("krimi:*" matches "krimis"). Only letters and digits survive, so the
 * result is safe to pass to to_tsquery().
 */
export function toPrefixTsQuery(text: string): string | null {
  const unique = [...new Set(meaningfulWords(text))];
  return unique.length > 0 ? unique.map((w) => `${w}:*`).join(" | ") : null;
}

export function meaningfulWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 2 && !STOP_WORDS.has(w),
  );
}

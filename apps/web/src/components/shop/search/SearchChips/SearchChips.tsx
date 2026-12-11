import { Landmark } from "@/i18n/client/Landmark";
import { Link } from "@/i18n/client/Link";
import { cn } from "@/lib/utils";

import { UseAgainText } from "../SearchChipText/UseAgainText";
import { ChipRow } from "./ChipRow";
import { isStrictConstraint } from "./is-strict-constraint";
import { searchHref } from "./search-href";
import { SearchChipsProps } from "./SearchChips.types";

/**
 * Each × is a plain link, so it works without JavaScript.
 */
export function SearchChips({ q, chips, ignored }: SearchChipsProps) {
  if (chips.length === 0 && ignored.length === 0) return null;

  const strict = chips.filter((c) => isStrictConstraint(c.constraint));
  const preferences = chips.filter((c) => !isStrictConstraint(c.constraint));

  return (
    <Landmark as="section" labelKey="chips.label" className="grid gap-2">
      {strict.length > 0 && <ChipRow title="chips.always" q={q} chips={strict} ignored={ignored} />}
      {preferences.length > 0 && (
        <ChipRow
          title="chips.preferences"
          hint="chips.preferencesHint"
          q={q}
          chips={preferences}
          ignored={ignored}
        />
      )}
      {ignored.length > 0 && (
        <ul className="flex flex-wrap items-center gap-2">
          {ignored.map((constraint) => (
            <li key={`ignored-${constraint}`}>
              <Link
                href={searchHref(
                  q,
                  ignored.filter((c) => c !== constraint),
                )}
                scroll={false}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-ink-muted",
                  "hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <span aria-hidden>+</span> <UseAgainText constraint={constraint} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Landmark>
  );
}

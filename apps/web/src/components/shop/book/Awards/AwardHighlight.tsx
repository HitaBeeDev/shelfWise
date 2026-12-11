import type { Award } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";

import { label } from "./label";
import { Laurel } from "./Laurel";

/**
 */
export function AwardHighlight({ awards }: { awards: Award[] }) {
  const top = awards[0];
  if (!top) return null;
  const more = awards.length - 1;
  return (
    <a
      href="#awards-heading"
      className="flex items-start gap-1.5 justify-self-start rounded-xs text-sm text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Laurel />
      <span>
        <T k={top.result === "won" ? "awards.winner" : "awards.shortlisted"} />
        <span lang="en">{label(top)}</span>
        {more > 0 && (
          <span className="text-ink-muted">
            {" · "}
            <T k="awards.more" vars={{ count: more }} />
          </span>
        )}
      </span>
    </a>
  );
}

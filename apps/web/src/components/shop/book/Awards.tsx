import type { Award } from "@shelfwise/shared";

import { RichT, T } from "@/i18n/client";

const label = (award: Award) => (award.year ? `${award.name}, ${award.year}` : award.name);

const Laurel = () => (
  <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-star">
    <path
      d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6z"
      fill="currentColor"
    />
  </svg>
);

/**
 * ★ One line under the title: the work's first win, or its first shortlisting, linking
 * to the full list (CHECKLIST 25.1). Nothing when there are no awards.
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

/**
 * ★ The work's awards and nominations from Wikidata (CHECKLIST 25.1): wins, then
 * shortlists, each by year. Nothing at all when there are none.
 */
export function Awards({ awards }: { awards: Award[] }) {
  if (awards.length === 0) return null;
  const groups = [
    { title: "awards.won" as const, items: awards.filter((a) => a.result === "won") },
    {
      title: "awards.nominated" as const,
      items: awards.filter((a) => a.result === "nominated"),
    },
  ].filter((group) => group.items.length > 0);
  return (
    <section aria-labelledby="awards-heading" className="grid gap-3">
      {/* The highlight links here: clear of the sticky header. */}
      <h2 id="awards-heading" className="scroll-mt-24 font-serif text-2xl">
        <T k="awards.title" />
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((group) => (
          <div key={group.title} className="grid content-start gap-2">
            <h3 className="text-sm font-medium text-ink-muted">
              <T k={group.title} />
            </h3>
            <ul lang="en" className="grid gap-1.5 text-sm">
              {group.items.map((award) => (
                <li key={label(award)} className="flex items-start gap-2">
                  {award.result === "won" ? (
                    <Laurel />
                  ) : (
                    <span
                      aria-hidden
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-line-strong"
                    />
                  )}
                  <span className="min-w-0">
                    {award.name}
                    {award.year && <span className="text-ink-muted"> · {award.year}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-muted">
        <RichT
          k="awards.from"
          tags={{
            link: (
              <a
                href="https://www.wikidata.org"
                className="underline hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
              />
            ),
          }}
        />
      </p>
    </section>
  );
}

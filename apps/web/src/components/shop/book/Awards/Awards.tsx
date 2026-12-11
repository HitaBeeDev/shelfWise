import type { Award } from "@shelfwise/shared";

import { RichT } from "@/i18n/client/RichT";
import { T } from "@/i18n/client/T";

import { label } from "./label";
import { Laurel } from "./Laurel";

/**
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
      <h2 id="awards-heading" className="font-serif text-2xl">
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

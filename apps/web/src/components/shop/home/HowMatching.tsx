import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ "Understand the match": the three ideas behind smart search, each with a small
 * picture drawn from what the search really shows (the same chip and reason styles as the
 * results page). Indigo throughout: this is the discovery system, not the shop.
 */
export function HowMatching() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      <Step
        n={1}
        title="Meaning, not keywords"
        body="Your words are read for what they mean, in English or German, and compared with every book's description, not only its title."
      >
        <div className="grid gap-2 text-sm">
          <span lang="de" className="rounded-sm border border-line bg-surface px-3 py-2">
            „ein spannender Krimi“
          </span>
          <span aria-hidden className="pl-3 font-serif text-lg leading-none text-discovery">
            ≈
          </span>
          <span lang="en" className="rounded-sm border border-line bg-surface px-3 py-2">
            “a gripping crime novel”
          </span>
        </div>
      </Step>
      <Step
        n={2}
        title="Hard limits stay hard"
        body="Price, length, language and author are always applied. Genres and moods are preferences: if nothing fits them all, we drop them and say so."
      >
        <div className="grid gap-2 text-xs">
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-discovery px-2.5 py-1 font-semibold text-discovery-ink">
              Under €15
            </span>
            <span className="text-ink-muted">always applied</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full border border-discovery/40 px-2.5 py-1 font-medium text-discovery">
              Mystery
            </span>
            <span className="text-ink-muted">a preference</span>
          </span>
        </div>
      </Step>
      <Step
        n={3}
        title="Every match explained"
        body="Each book says why it's there, so you can trust the list, or change the search when it read you wrong."
      >
        <div aria-hidden className="flex items-center gap-3">
          <span className="aspect-[2/3] w-9 shrink-0 rounded-xs bg-cover-3 shadow-book" />
          <span className="grid gap-1.5">
            <span className="h-2.5 w-28 rounded-xs bg-line" />
            <span className="flex flex-wrap gap-1">
              {["under €15", "mystery", "well rated"].map((reason) => (
                <span
                  key={reason}
                  className="rounded-xs bg-discovery-soft px-1.5 py-0.5 text-[0.6875rem] text-discovery"
                >
                  {reason}
                </span>
              ))}
            </span>
          </span>
        </div>
      </Step>
    </ol>
  );
}

function Step({
  n,
  title,
  body,
  children,
}: {
  n: number;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <li
      className={cn(
        "grid content-between gap-6 rounded-lg border border-line bg-surface-sunken/50 p-5 sm:p-6",
        "transition-[translate,border-color] duration-(--motion-hover) ease-emphasis hover:-translate-y-0.5 hover:border-discovery/40",
      )}
    >
      <div className="grid gap-2">
        <span className="font-mono text-xs tracking-widest text-discovery">
          {String(n).padStart(2, "0")}
        </span>
        <h3 className="font-serif text-xl leading-snug">{title}</h3>
        <p className="text-sm text-pretty text-ink-muted">{body}</p>
      </div>
      {children}
    </li>
  );
}

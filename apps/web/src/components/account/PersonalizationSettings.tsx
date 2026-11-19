"use client";

import Link from "next/link";

import { PersonalizationSwitch } from "@/components/shop/personal/PersonalizationSwitch";
import { usePersonalization } from "@/components/shop/personal/use-personalization";
import { routes } from "@/lib/routes";

const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Europe/Berlin" });

/**
 * ★ Settings → Personalised suggestions (CHECKLIST 25.2): the consent switch, what it
 * covers, and since when it's on. Off = the homepage's generic sections only.
 */
export function PersonalizationSettings() {
  const personalization = usePersonalization();
  if (!personalization) return <p className="text-sm text-ink-muted">Loading…</p>;
  return (
    <div className="grid content-start gap-3 text-sm">
      <PersonalizationSwitch />
      <p className="text-ink-muted">
        When on, the homepage shows shelves picked for you: the next book in series you bought from,
        more by your authors, books like the ones you opened, and picks from your purchases,
        ratings, interests and the books you marked “Not interested”. When off, you see the same
        homepage as everyone else, and none of that is used.
      </p>
      <p className="text-ink-muted" aria-live="polite">
        {personalization.enabled && personalization.since
          ? `On since ${DATE.format(new Date(personalization.since))}.`
          : "Off."}{" "}
        <Link
          href={`${routes.privacy()}#data`}
          className="text-accent underline underline-offset-4"
        >
          How we use your data
        </Link>
      </p>
    </div>
  );
}

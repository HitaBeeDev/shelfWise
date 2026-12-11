"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { pad2 } from "@/lib/pad2";
import { routes } from "@/lib/routes";

const STEPS = [
  { href: routes.books(), label: "edition.journal.step1", note: "edition.journal.step1Note" },
  {
    href: routes.accountBookshelf(),
    label: "edition.journal.step2",
    note: "edition.journal.step2Note",
  },
  {
    href: routes.accountGiftCards(),
    label: "edition.journal.step3",
    note: "edition.journal.step3Note",
  },
] as const;

export function FirstSteps() {
  const t = useT();
  return (
    <ol className="grid @xl:grid-cols-3 @xl:gap-6">
      {STEPS.map((step, i) => (
        <li key={step.href} className="border-b border-line @xl:border-t @xl:border-b-0">
          <Link
            href={step.href}
            className="group/step grid gap-1 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <span className="text-xs font-medium text-vermilion-deep tabular-nums">
              {pad2(i + 1)}
            </span>
            <span className="flex items-center gap-2 font-medium">
              {t(step.label)}
              <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/step:translate-x-(--hover-nudge)" />
            </span>
            <span className="text-sm text-ink-muted">{t(step.note)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

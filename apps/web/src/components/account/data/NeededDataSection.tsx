"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { GroupHeading } from "./GroupHeading";
import { NEEDED } from "./neededData";
import { NeededDataRow } from "./NeededDataRow";
import { TEXT_ACTION } from "./textAction";

export function NeededDataSection() {
  const t = useT();
  return (
    <section aria-labelledby="data-needed">
      <GroupHeading id="data-needed" title={t("data.needed")} hint={t("data.neededHint")} />
      <dl>
        {NEEDED.map((row) => (
          <NeededDataRow key={row.title} row={row} />
        ))}
      </dl>
      <p className="pt-4 text-sm text-ink-muted">
        {t("data.more")}{" "}
        <Link href={routes.privacy()} className={TEXT_ACTION}>
          {t("data.policy")}
        </Link>
      </p>
    </section>
  );
}

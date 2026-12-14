"use client";

import { useT } from "@/i18n/client/use-t";

import { GroupHeading } from "./GroupHeading";
import { NEEDED } from "./neededData";
import { NeededDataRow } from "./NeededDataRow";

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
    </section>
  );
}

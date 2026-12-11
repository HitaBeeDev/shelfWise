"use client";

import { useUser } from "@/components/providers/auth/use-user";
import { useT } from "@/i18n/client/use-t";

import { DeleteHistory } from "./DeleteHistory";
import { GroupHeading } from "./GroupHeading";
import { HiddenRow } from "./HiddenRow";
import { HistoryRow } from "./HistoryRow";
import { InterestsRow } from "./InterestsRow";
import { NeededDataSection } from "./NeededDataSection";
import { PersonalizationRow } from "./PersonalizationRow";

/**
 * Every switch shows the saved state from the API, never an optimistic one. The same hooks
 * drive the homepage, so the shop follows at once.
 */
export function PrivacyCenter() {
  const { user } = useUser();
  const t = useT();
  if (!user) return null;

  return (
    <div className="grid gap-10 pt-8 md:pt-10">
      <section aria-labelledby="data-optional">
        <GroupHeading id="data-optional" title={t("data.optional")} hint={t("data.optionalHint")} />
        <PersonalizationRow />
        <HistoryRow />
        <InterestsRow userId={user.id} />
        <HiddenRow />
      </section>

      <DeleteHistory />

      <NeededDataSection />
    </div>
  );
}

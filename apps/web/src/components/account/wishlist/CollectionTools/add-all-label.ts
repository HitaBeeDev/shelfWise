import type { useT } from "@/i18n/client/use-t";

import type { Stage } from "./add-all.types";

interface Counts {
  eligible: number;
  available: number;
  listed: number;
  total: string;
}

/** What the button says: the run's progress or result, else what a press would add. */
export function addAllLabel(
  stage: Stage,
  { eligible, available, listed, total }: Counts,
  t: ReturnType<typeof useT>,
) {
  if (stage.kind === "adding") return t("wishPage.addAll.adding");
  if (stage.kind === "done") {
    if (stage.failed === 0) {
      const key = stage.added === 1 ? "wishPage.addAll.added.one" : "wishPage.addAll.added.other";
      return t(key, { count: stage.added });
    }
    return t("wishPage.addAll.partial", { added: stage.added, count: stage.added + stage.failed });
  }
  if (eligible === 0) return t("wishPage.addAll.inCart");
  if (eligible === listed) return t("wishList.addAll", { total });
  if (eligible === available) return t("wishList.addInStock", { count: eligible, total });
  return t("wishPage.addAll.rest", { count: eligible, total });
}

import type { PersonalReason, PersonalShelfKind } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config";
import { getT, type MessageKey } from "@/i18n/messages";

/** Heading and one line under it, per personal shelf (CHECKLIST 25.2): dictionary keys. */
export const PERSONAL_SHELF_COPY: Record<
  PersonalShelfKind,
  { title: MessageKey; description: MessageKey }
> = {
  NEXT_IN_SERIES: {
    title: "personal.NEXT_IN_SERIES.title",
    description: "personal.NEXT_IN_SERIES.description",
  },
  MORE_BY_AUTHORS: {
    title: "personal.MORE_BY_AUTHORS.title",
    description: "personal.MORE_BY_AUTHORS.description",
  },
  SIMILAR_TO_VIEWED: {
    title: "personal.SIMILAR_TO_VIEWED.title",
    description: "personal.SIMILAR_TO_VIEWED.description",
  },
  PICKED_FOR_YOU: {
    title: "personal.PICKED_FOR_YOU.title",
    description: "personal.PICKED_FOR_YOU.description",
  },
  RECENTLY_VIEWED: {
    title: "personal.RECENTLY_VIEWED.title",
    description: "personal.RECENTLY_VIEWED.description",
  },
};

/** The one line under a book card that says why it's there; null when the shelf says it. */
export function reasonLabel(reason: PersonalReason, lang: Locale = "en"): string | null {
  const t = getT(lang);
  switch (reason.type) {
    case "series":
      return t("personal.reason.series", { position: reason.position, series: reason.series });
    case "author":
      return t("personal.reason.author", { name: reason.author.name });
    case "viewed":
      return t("personal.reason.viewed", { title: reason.title });
    case "liked":
      return t("personal.reason.liked", { title: reason.title });
    case "interest":
      return t("personal.reason.interest", { genre: reason.genre });
    case "recent":
      return null;
  }
}

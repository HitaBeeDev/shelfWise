import type { PersonalReason, PersonalShelfKind } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { type MessageKey } from "@/i18n/messages/messages.types";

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

/** Null when the shelf heading already says it. */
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

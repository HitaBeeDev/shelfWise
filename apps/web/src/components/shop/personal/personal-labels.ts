import type { PersonalReason, PersonalShelfKind } from "@shelfwise/shared";

/** Heading and one line under it, per personal shelf (CHECKLIST 25.2). */
export const PERSONAL_SHELF_COPY: Record<
  PersonalShelfKind,
  { title: string; description: string }
> = {
  NEXT_IN_SERIES: {
    title: "Next in your series",
    description: "The next book we have in series you've bought from.",
  },
  MORE_BY_AUTHORS: {
    title: "More by authors you bought",
    description: "Other books by writers already on your shelf.",
  },
  SIMILAR_TO_VIEWED: {
    title: "Like what you looked at",
    description: "Close to the books you opened recently.",
  },
  PICKED_FOR_YOU: {
    title: "Picked for you",
    description: "From what you've bought, how you rated it and the genres you like.",
  },
  RECENTLY_VIEWED: {
    title: "Recently viewed",
    description: "The books you opened, newest first.",
  },
};

/** The one line under a book card that says why it's there; null when the shelf says it. */
export function reasonLabel(reason: PersonalReason): string | null {
  switch (reason.type) {
    case "series":
      return `Book ${reason.position} of ${reason.series}`;
    case "author":
      return `By ${reason.author.name}`;
    case "viewed":
      return `Because you looked at ${reason.title}`;
    case "liked":
      return `Because you liked ${reason.title}`;
    case "interest":
      return `Popular in ${reason.genre}`;
    case "recent":
      return null;
  }
}

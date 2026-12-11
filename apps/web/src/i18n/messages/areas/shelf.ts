import { shelfAccountBookshelfBetween } from "./shelf/account-bookshelf-between";
import { shelfEntryCard } from "./shelf/entry-card";
import { shelfGeneral } from "./shelf/general";
import { shelfTools } from "./shelf/tools";

/** The bookshelf (Account → Bookshelf) and its picker on the book page. */
export const shelf = {
  ...shelfGeneral,
  ...shelfEntryCard,
  ...shelfTools,
  ...shelfAccountBookshelfBetween,
};

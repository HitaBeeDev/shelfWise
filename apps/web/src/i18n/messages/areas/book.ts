import { bookCoverZoom } from "./book/cover-zoom";
import { bookGeneral } from "./book/general";
import { bookReviews } from "./book/reviews";

/** The book page and its parts (components/shop/book, app/[lang]/(shop)/book). */
export const book = {
  ...bookGeneral,
  ...bookCoverZoom,
  ...bookReviews,
};

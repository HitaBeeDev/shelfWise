import { type BookFormValues } from "./book-form.types";
import { EMPTY_BOOK_FORM } from "./empty-book-form";

export const valid: BookFormValues = {
  ...EMPTY_BOOK_FORM,
  isbn: "978-3-16-148410-0",
  title: "Der Winterkrimi",
  description: "Ein Mord im Schnee.",
  authors: [{ authorId: "aut_1", name: "Anna Berg", role: "AUTHOR" }],
  pages: "312",
  publishedYear: "2024",
  publisher: "Kiepenheuer",
  genreId: "gen_1",
  tags: "winter, Krimi, winter ",
  price: "12,90",
  stock: "5",
};

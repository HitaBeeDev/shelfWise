/** Every internal URL, built in one place. */
export const routes = {
  home: () => "/",
  books: () => "/books",
  genre: (slug: string) => `/books/${slug}`,
  book: (slug: string) => `/book/${slug}`,
  author: (slug: string) => `/authors/${slug}`,
  search: (q: string) => `/search?q=${encodeURIComponent(q)}`,
  cart: () => "/cart",
  checkout: () => "/checkout",
  checkoutConfirmation: () => "/checkout/confirmation",
  account: () => "/account",
  signIn: () => "/auth/signin",
  shipping: () => "/shipping",
  impressum: () => "/impressum",
  privacy: () => "/datenschutz",
} as const;

export const FORMAT_LABEL = { PAPERBACK: "Paperback", HARDCOVER: "Hardcover" } as const;
export const LANGUAGE_LABEL = { en: "English", de: "Deutsch" } as const;

/** Open Library page for an edition, for cover attribution. Looked up by ISBN. */
export const openLibraryIsbnUrl = (isbn: string) => `https://openlibrary.org/isbn/${isbn}`;

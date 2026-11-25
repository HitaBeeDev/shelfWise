import type { Language } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard";

import { homeBooks } from "./home-books";

/** Six popular in-stock books not already on the hero's bookcase. */
export async function PopularBooks({ language }: { language: Language }) {
  const { popular } = await homeBooks(language);
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
      {popular.map((book) => (
        <li key={book.id}>
          <BookCard
            book={book}
            sizes="(min-width: 1280px) 200px, (min-width: 1024px) 16vw, (min-width: 640px) 31vw, 45vw"
          />
        </li>
      ))}
    </ul>
  );
}

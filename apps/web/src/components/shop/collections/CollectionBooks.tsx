import type { Collection } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import { Reveal } from "@/components/ui/Reveal";
import { bookGrid } from "@/lib/book-grid";

const GRID = bookGrid();

export function CollectionBooks({ books }: { books: Collection["books"] }) {
  return (
    <Reveal>
      <ul className={GRID}>
        {books.map(({ book, note }, i) => (
          <li key={book.id}>
            <BookCard book={book} priority={i < 4}>
              {note && <p className="text-xs text-ink-muted italic">“{note}”</p>}
            </BookCard>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

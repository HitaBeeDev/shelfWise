import { BookCover } from "@/components/shop/BookCover/BookCover";
import { PriceTag } from "@/components/shop/PriceTag/PriceTag";
import { Card } from "@/components/ui/Card";

const SAMPLE_BOOKS = [
  { title: "The Hobbit", author: "J. R. R. Tolkien", coverId: 14627509, genre: "fantasy" },
  { title: "Der Name der Rose", author: "Umberto Eco", coverId: null, genre: "historical" },
  {
    title: "A Very Long Title That Has To Wrap Over Several Lines Gracefully",
    author: "Haruki Murakami, Jay Rubin",
    coverId: null,
    genre: "literary",
  },
  { title: "Tod auf dem Nil", author: "Agatha Christie", coverId: null, genre: "mystery" },
];

export function CoverSamples() {
  return (
    <>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {SAMPLE_BOOKS.map((book) => (
          <Card key={book.title} padding="sm" className="grid gap-3">
            <BookCover
              title={book.title}
              authorNames={book.author}
              coverId={book.coverId}
              genreSlug={book.genre}
              sizes="(min-width: 640px) 220px, 45vw"
            />
            <div className="grid gap-1">
              <p className="line-clamp-2 font-serif leading-snug">{book.title}</p>
              <p className="text-xs text-ink-muted">{book.author}</p>
            </div>
            <PriceTag cents={1299} size="sm" />
          </Card>
        ))}
      </div>
      <PriceTag cents={2400} size="lg" />
    </>
  );
}

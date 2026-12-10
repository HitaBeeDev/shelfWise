import { BookGrid } from "@/components/shop/BookGrid";
import { T } from "@/i18n/client";
import { getSimilarBooks } from "@/lib/server-api";

type Params = PageProps<"/[lang]/book/[slug]">["params"];

export async function SimilarBooksFromParams({ params }: { params: Params }) {
  const { items } = await getSimilarBooks((await params).slug);
  if (items.length === 0)
    return (
      <p className="text-ink-muted">
        <T k="bookPage.noSimilar" />
      </p>
    );
  return <BookGrid books={items.slice(0, 5)} />;
}

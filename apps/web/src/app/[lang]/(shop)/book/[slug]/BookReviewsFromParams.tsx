import { Reviews } from "@/components/shop/book/Reviews";
import { getBook } from "@/lib/server-api/get-book";

type Params = PageProps<"/[lang]/book/[slug]">["params"];

export async function BookReviewsFromParams({ params }: { params: Params }) {
  const book = await getBook((await params).slug);
  return book ? <Reviews slug={book.slug} title={book.title} /> : null;
}

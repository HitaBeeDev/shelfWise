import { type BookDetail } from "@shelfwise/shared";

import { JsonLd } from "@/components/seo/JsonLd";

import { bookGraph } from "./book-graph";

export function BookJsonLd({ book }: { book: BookDetail }) {
  return <JsonLd data={bookGraph(book)} />;
}

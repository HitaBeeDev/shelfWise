import type { ProviderBook } from "../book-provider.js";

/**
 * Deals one book from each shelf in turn; an author already on the page waits for later,
 * and a shelf with nothing but waiting authors is done.
 */
export function dealRoundRobin(queues: ProviderBook[][]): ProviderBook[] {
  const books: ProviderBook[] = [];
  const authors = new Set<string>();
  const works = new Set<string>();
  while (queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      const index = queue.findIndex(
        (b) => !works.has(b.workKey) && !b.authors.some((a) => authors.has(personKey(a.name))),
      );
      if (index < 0) {
        queue.length = 0;
        continue;
      }
      const [book] = queue.splice(index, 1);
      books.push(book!);
      works.add(book!.workKey);
      book!.authors.forEach((a) => authors.add(personKey(a.name)));
    }
  }
  return books;
}

/** "Ana Huang", "ana  huang", "Ana Huang " → one person, for one book per author per page. */
function personKey(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

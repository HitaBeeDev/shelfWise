export function shelfBooks<T extends { book: { stock: number } }>(books: T[], size: number): T[] {
  return [
    ...books.filter((b) => b.book.stock > 0),
    ...books.filter((b) => b.book.stock === 0),
  ].slice(0, size);
}

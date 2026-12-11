import { type BookDetail, coverImageUrl } from "@shelfwise/shared";

export function coverUrl(book: BookDetail): string | undefined {
  return coverImageUrl(book) ?? undefined;
}

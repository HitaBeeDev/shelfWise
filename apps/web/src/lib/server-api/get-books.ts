import { type BookListQueryInput } from "@shelfwise/shared";
import { connection } from "next/server";

import { cachedBooks } from "./cached-books";

export async function getBooks(query: BookListQueryInput) {
  await connection();
  return cachedBooks(query);
}

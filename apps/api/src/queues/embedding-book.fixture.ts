import { buildBookDocument, contentHash } from "../embeddings/book-document.js";

export const book = {
  id: "0190a000-0000-7000-8000-000000000001",
  title: "Dune",
  subtitle: null,
  authorNames: "Frank Herbert",
  tags: ["desert planet", "politics"],
  description: "A boy and a desert planet.",
};
export const hash = contentHash(buildBookDocument(book));

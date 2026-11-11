import { type BookDocumentInput, buildBookDocument, contentHash } from "./book-document.ts";

/** What is stored for a book's current vector, if any (ProductEmbedding). */
export interface StoredEmbedding {
  contentHash: string;
  model: string;
}

export interface EmbeddingTodo {
  id: string;
  document: string;
  hash: string;
}

/**
 * The books whose vector is missing or out of date (CHECKLIST 12.1): a book is skipped
 * only when its document hashes to the stored `contentHash` **and** the stored `model`
 * is the current model key. Used by the seed (whole catalog) and the embeddings queue
 * (edited books), so both agree on what "unchanged" means.
 */
export function booksToEmbed(
  books: readonly (BookDocumentInput & { id: string })[],
  stored: ReadonlyMap<string, StoredEmbedding>,
  modelKey: string,
): EmbeddingTodo[] {
  return books.flatMap((book) => {
    const document = buildBookDocument(book);
    const hash = contentHash(document);
    const current = stored.get(book.id);
    return current?.contentHash === hash && current.model === modelKey
      ? []
      : [{ id: book.id, document, hash }];
  });
}

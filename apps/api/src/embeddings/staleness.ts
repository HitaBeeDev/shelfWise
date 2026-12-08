import { type BookDocumentInput, buildBookDocument, contentHash } from "./book-document.ts";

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
 * A book is skipped only when both its content hash and model key match. Shared by the
 * seed and the embeddings queue so they agree on what "unchanged" means.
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

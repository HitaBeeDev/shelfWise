import { createHash } from "node:crypto";

import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { EMBEDDING_MODEL_KEY } from "../src/embeddings/model-id.js";

/**
 * Deterministic 384-dim vectors from the text, under the real model key (so the shared
 * database's staleness checks behave as with the real model). Only used through
 * `embed()` directly, never by a running worker, so it never writes other books' vectors.
 */
export class FakeEmbeddings extends EmbeddingService {
  readonly model = EMBEDDING_MODEL_KEY;
  readonly dimensions = 384;
  calls = 0;
  protected embedBatch(texts: string[]): Promise<number[][]> {
    this.calls += texts.length;
    return Promise.resolve(
      texts.map((t) => {
        const bytes = createHash("sha256").update(t).digest();
        return Array.from({ length: 384 }, (_, i) => bytes[i % 32]! - 127.5);
      }),
    );
  }
}

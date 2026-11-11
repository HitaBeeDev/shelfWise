import { Injectable } from "@nestjs/common";

import { EMBEDDING_MODEL } from "./model-id.js";

/**
 * The embedding provider behind smart search (CHECKLIST 12.1). Everything that embeds
 * (search queries, the embedding worker, the seed) depends on this class, never on
 * transformers.js, so the provider can be swapped (a hosted API, a fake in tests) by
 * binding another implementation in EmbeddingsModule.
 *
 * Also the Nest injection token: `constructor(private readonly embeddings: EmbeddingService)`.
 */
export abstract class EmbeddingService {
  /** Stored as ProductEmbedding.model: vectors from different models can't be compared. */
  abstract readonly model: string;
  abstract readonly dimensions: number;

  /** One unit-length vector per text, in the same order. */
  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const vectors = await this.embedBatch(texts);
    if (vectors.length !== texts.length) {
      throw new Error(`${this.model} returned ${vectors.length} vectors for ${texts.length} texts`);
    }
    for (const vector of vectors) {
      if (vector.length !== this.dimensions) {
        throw new Error(
          `${this.model} returned ${vector.length} dimensions, not ${this.dimensions}`,
        );
      }
    }
    return vectors;
  }

  /** The provider call; `embed()` checks its output. */
  protected abstract embedBatch(texts: string[]): Promise<number[][]>;
}

/**
 * Default provider: transformers.js running the model files bundled in the image
 * (src/embeddings/embedding-model.ts). Free, local, no API key. The library and the model
 * are loaded on the first call and reused; the import is dynamic so a process that never
 * embeds (most API requests) doesn't pay ~200 MB for the ONNX runtime.
 */
@Injectable()
export class TransformersEmbeddingService extends EmbeddingService {
  readonly model = EMBEDDING_MODEL.id;
  readonly dimensions = EMBEDDING_MODEL.dimensions;
  private loading: ReturnType<typeof this.load> | undefined;

  private async load() {
    const { loadEmbedder } = await import("./embedding-model.js");
    return loadEmbedder();
  }

  protected async embedBatch(texts: string[]): Promise<number[][]> {
    // A failed load is retried on the next call instead of being cached forever.
    this.loading ??= this.load().catch((error: unknown) => {
      this.loading = undefined;
      throw error;
    });
    const embed = await this.loading;
    return embed(texts);
  }
}

import { Injectable, Logger, type OnApplicationBootstrap, Optional } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { EMBEDDING_MODEL, EMBEDDING_MODEL_KEY } from "./model-id.js";

/** Scales a vector to length 1. A zero or non-finite vector can't be compared: an error. */
export function normalize(vector: readonly number[], model = "provider"): number[] {
  const length = Math.hypot(...vector);
  if (!Number.isFinite(length) || length === 0) {
    throw new Error(`${model} returned a vector that can't be normalized (length ${length})`);
  }
  return vector.map((x) => x / length);
}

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

  /**
   * One unit-length vector per text, in the same order. Normalized here, whatever the
   * provider returns, so cosine distance (`<=>`) and dot product rank the same and
   * vectors from the seed, the worker and search queries are always comparable.
   */
  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const vectors = await this.embedBatch(texts);
    if (vectors.length !== texts.length) {
      throw new Error(`${this.model} returned ${vectors.length} vectors for ${texts.length} texts`);
    }
    return vectors.map((vector) => {
      if (vector.length !== this.dimensions) {
        throw new Error(
          `${this.model} returned ${vector.length} dimensions, not ${this.dimensions}`,
        );
      }
      return normalize(vector, this.model);
    });
  }

  /** Prepares the provider (loads a model, opens a connection). No-op by default. */
  async warmUp(): Promise<void> {}

  /** The provider call; `embed()` checks its output. */
  protected abstract embedBatch(texts: string[]): Promise<number[][]>;
}

/**
 * Default provider: transformers.js running the model files bundled in the image
 * (src/embeddings/embedding-model.ts). Free, local, no API key.
 *
 * Loaded once per process and reused. Loading starts when the app boots (API and worker),
 * in the background: the first search doesn't wait seconds for the model, and boot isn't
 * blocked if the files are missing (that is logged, and the next embed call retries).
 * Tests skip the preload; they load on first use, or not at all.
 */
@Injectable()
export class TransformersEmbeddingService
  extends EmbeddingService
  implements OnApplicationBootstrap
{
  readonly model = EMBEDDING_MODEL_KEY;
  readonly dimensions = EMBEDDING_MODEL.dimensions;
  private readonly log = new Logger("Embeddings");
  private loading: ReturnType<typeof this.load> | undefined;

  constructor(@Optional() private readonly config?: AppConfig) {
    super();
  }

  onApplicationBootstrap(): void {
    if (this.config?.env.NODE_ENV === "test") return;
    const started = performance.now();
    this.warmUp().then(
      () => this.log.log(`${this.model} loaded in ${Math.round(performance.now() - started)} ms`),
      (error: unknown) =>
        this.log.error(`${this.model} failed to load: ${(error as Error).message}`),
    );
  }

  /** Loads the model now (idempotent); embed calls reuse it. */
  override async warmUp(): Promise<void> {
    await this.embedder();
  }

  private async load() {
    // Same extension as this file: `.ts` under Vitest, `.js` in the build (tsc doesn't
    // rewrite the extension of a dynamic import).
    const extension = import.meta.url.endsWith(".ts") ? ".ts" : ".js";
    const module = (await import(
      new URL(`./embedding-model${extension}`, import.meta.url).href
    )) as typeof import("./embedding-model.ts");
    return module.loadEmbedder();
  }

  private embedder() {
    // A failed load is retried on the next call instead of being cached forever.
    this.loading ??= this.load().catch((error: unknown) => {
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  protected async embedBatch(texts: string[]): Promise<number[][]> {
    const embed = await this.embedder();
    return embed(texts);
  }
}

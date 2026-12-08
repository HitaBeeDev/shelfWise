import { Injectable, Logger, type OnApplicationBootstrap, Optional } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { EMBEDDING_MODEL, EMBEDDING_MODEL_KEY } from "./model-id.js";

/** Throws for zero or non-finite vectors, which can't be compared. */
export function normalize(vector: readonly number[], model = "provider"): number[] {
  const length = Math.hypot(...vector);
  if (!Number.isFinite(length) || length === 0) {
    throw new Error(`${model} returned a vector that can't be normalized (length ${length})`);
  }
  return vector.map((x) => x / length);
}

/**
 * Everything that embeds depends on this class, never on transformers.js, so the provider
 * can be swapped in EmbeddingsModule. Also the injection token.
 */
export abstract class EmbeddingService {
  /** Vectors from different models can't be compared. */
  abstract readonly model: string;
  abstract readonly dimensions: number;

  /**
   * Normalised here whatever the provider returns, so cosine distance and dot product rank
   * the same and vectors from every source stay comparable.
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

  async warmUp(): Promise<void> {}

  protected abstract embedBatch(texts: string[]): Promise<number[][]>;
}

/**
 * transformers.js with the model files bundled in the image. Loading starts in the
 * background at boot, so the first search doesn't wait and missing files don't block boot
 * (the next call retries). Tests skip the preload.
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

  override async warmUp(): Promise<void> {
    await this.embedder();
  }

  private async load() {
    // tsc doesn't rewrite the extension of a dynamic import.
    const extension = import.meta.url.endsWith(".ts") ? ".ts" : ".js";
    const module = (await import(
      new URL(`./embedding-model${extension}`, import.meta.url).href
    )) as typeof import("./embedding-model.ts");
    return module.loadEmbedder();
  }

  private embedder() {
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

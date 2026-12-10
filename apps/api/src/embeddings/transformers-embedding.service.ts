import { Injectable, Logger, type OnApplicationBootstrap, Optional } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { EmbeddingService } from "./embedding.service.js";
import { EMBEDDING_MODEL, EMBEDDING_MODEL_KEY } from "./model-id.js";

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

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

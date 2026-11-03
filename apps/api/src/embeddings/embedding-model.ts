import { fileURLToPath } from "node:url";

import { env, type FeatureExtractionPipeline, pipeline } from "@huggingface/transformers";

/**
 * The embedding model (DECISIONS: multilingual, because books and queries are English and
 * German). Its files live in `apps/api/models/`, downloaded once by
 * `scripts/download-model.ts`: at image build time in production, on first use in dev.
 */
export const EMBEDDING_MODEL = {
  id: "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
  dimensions: 384,
  /** 8-bit quantized ONNX: ~4x smaller and faster, near-identical rankings. */
  dtype: "q8",
} as const;

/** `apps/api/models`, from both `src/embeddings` (tests) and `dist/embeddings` (build). */
export const MODELS_DIR =
  process.env.EMBEDDING_MODELS_DIR ?? fileURLToPath(new URL("../../models", import.meta.url));

/**
 * Points transformers.js at `MODELS_DIR` for reading and caching. In production it never
 * downloads: a missing model is a build bug, and a download on every cold start would
 * cost seconds and ~120 MB each time (Render's disk is wiped on restart).
 */
export function configureTransformers(production = process.env.NODE_ENV === "production"): void {
  env.localModelPath = MODELS_DIR;
  env.cacheDir = MODELS_DIR;
  env.allowLocalModels = true;
  env.allowRemoteModels = !production;
}

/** Text in, one 384-number unit vector per text (mean pooled, cosine-ready). */
export type Embed = (texts: string[]) => Promise<number[][]>;

export async function loadEmbedder(): Promise<Embed> {
  configureTransformers();
  const extractor: FeatureExtractionPipeline = await pipeline(
    "feature-extraction",
    EMBEDDING_MODEL.id,
    { dtype: EMBEDDING_MODEL.dtype },
  );
  return async (texts) => {
    const output = await extractor(texts, { pooling: "mean", normalize: true });
    return output.tolist() as number[][];
  };
}

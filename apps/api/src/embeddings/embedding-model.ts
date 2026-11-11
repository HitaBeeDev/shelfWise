import { fileURLToPath } from "node:url";

import {
  env,
  type FeatureExtractionPipeline,
  mean_pooling,
  pipeline,
  type Tensor,
} from "@huggingface/transformers";

import { EMBEDDING_MODEL, EMBEDDING_MODEL_KEY } from "./model-id.ts";

export { EMBEDDING_MODEL, EMBEDDING_MODEL_KEY };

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
  // Same steps as calling `extractor(texts, { pooling: "mean", normalize: true })`, except
  // the input is cut at EMBEDDING_MODEL.maxTokens: the pipeline only truncates at the
  // tokenizer's own limit (512), and that limit can't be overridden.
  const { tokenizer, model } = extractor;
  return async (texts) => {
    const inputs = tokenizer(texts, {
      padding: true,
      truncation: true,
      max_length: EMBEDDING_MODEL.maxTokens,
    });
    const outputs = (await model(inputs)) as { last_hidden_state: Tensor };
    const pooled = mean_pooling(outputs.last_hidden_state, inputs.attention_mask);
    return pooled.normalize(2, -1).tolist() as number[][];
  };
}

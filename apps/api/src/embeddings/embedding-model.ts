import path from "node:path";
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

/**
 * Resolves the same from `src/embeddings` (tests) and `dist/embeddings` (build). Not
 * `new URL("../../models", import.meta.url)`: the website's bundler would take that for an
 * asset to bundle. On Vercel, EMBEDDING_MODELS_DIR is set by the API route.
 */
export const MODELS_DIR =
  process.env.EMBEDDING_MODELS_DIR ??
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../../models");

/**
 * Never downloads in production: a missing model is a build bug, and Render wipes the disk
 * on restart, so every cold start would fetch ~120 MB.
 */
export function configureTransformers(production = process.env.NODE_ENV === "production"): void {
  env.localModelPath = MODELS_DIR;
  env.cacheDir = MODELS_DIR;
  env.allowLocalModels = true;
  env.allowRemoteModels = !production;
}

/** One 384-dimension unit vector per text. */
export type Embed = (texts: string[]) => Promise<number[][]>;

/** `production` defaults to NODE_ENV; the download script passes false (a build may be production). */
export async function loadEmbedder(production?: boolean): Promise<Embed> {
  configureTransformers(production);
  const extractor: FeatureExtractionPipeline = await pipeline(
    "feature-extraction",
    EMBEDDING_MODEL.id,
    { dtype: EMBEDDING_MODEL.dtype },
  );
  // Same as `extractor(texts, { pooling: "mean", normalize: true })` but truncated at
  // EMBEDDING_MODEL.maxTokens: the pipeline only truncates at the tokenizer's own 512, and
  // that can't be overridden.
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

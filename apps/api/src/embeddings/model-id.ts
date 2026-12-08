/**
 * Multilingual because books and queries are English and German. Kept apart from
 * embedding-model.ts so code that only needs the id doesn't load transformers.js and ONNX.
 */
export const EMBEDDING_MODEL = {
  id: "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
  dimensions: 384,
  /** ~4x smaller and faster, with near-identical rankings. */
  dtype: "q8",
  /** What the model was trained on; the tokenizer alone would allow 512. */
  maxTokens: 128,
} as const;

/**
 * Includes the input limit because it changes the vectors too; a new key means re-embed.
 */
export const EMBEDDING_MODEL_KEY = `${EMBEDDING_MODEL.id}@${EMBEDDING_MODEL.maxTokens}`;

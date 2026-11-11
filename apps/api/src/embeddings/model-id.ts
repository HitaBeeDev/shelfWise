/**
 * The embedding model (DECISIONS: multilingual, because books and queries are English and
 * German). Its files live in `apps/api/models/`, downloaded once by
 * `scripts/download-model.ts`: at image build time in production, on first use in dev.
 *
 * Kept apart from embedding-model.ts so code that only needs the id (the API checking
 * whether a book needs re-embedding) doesn't load transformers.js and its ONNX runtime.
 */
export const EMBEDDING_MODEL = {
  id: "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
  dimensions: 384,
  /** 8-bit quantized ONNX: ~4x smaller and faster, near-identical rankings. */
  dtype: "q8",
  /**
   * Input is cut at this many tokens, as sentence-transformers does for this model
   * (max_seq_length 128, what it was trained on). The tokenizer alone would allow 512.
   */
  maxTokens: 128,
} as const;

/**
 * What ProductEmbedding.model stores: the model plus the input limit, since both change
 * the vectors. A different key means "re-embed", e.g. after changing `maxTokens`.
 */
export const EMBEDDING_MODEL_KEY = `${EMBEDDING_MODEL.id}@${EMBEDDING_MODEL.maxTokens}`;

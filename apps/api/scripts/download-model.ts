/**
 * Downloads the embedding model into `apps/api/models/` and proves it works offline.
 * Runs at image build time (Dockerfile), and locally with `pnpm --filter @shelfwise/api
 * model:download`. Re-running is cheap: files already there aren't fetched again.
 *
 * Plain Node (type stripping), no build step, so the Docker layer holding the model only
 * changes when this file or the model id changes.
 */
import { env } from "@huggingface/transformers";

import {
  configureTransformers,
  EMBEDDING_MODEL,
  loadEmbedder,
  MODELS_DIR,
} from "../src/embeddings/embedding-model.ts";

configureTransformers(false); // allowed to download
console.log(`Fetching ${EMBEDDING_MODEL.id} (${EMBEDDING_MODEL.dtype}) into ${MODELS_DIR}`);
await loadEmbedder();

// Now the production setting: no network. If this fails, something wasn't saved.
configureTransformers(true);
env.allowRemoteModels = false;
const embed = await loadEmbedder();
const [vector] = await embed(["ein spannender Krimi unter 12 Euro"]);
if (vector?.length !== EMBEDDING_MODEL.dimensions) {
  throw new Error(`Expected ${EMBEDDING_MODEL.dimensions} dimensions, got ${vector?.length}`);
}
console.log(`OK: loads offline and returns ${vector.length}-dimension vectors.`);

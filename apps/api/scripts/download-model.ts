/**
 * Downloads the embedding model into `apps/api/models/` and proves it works offline.
 * Runs in Vercel's build (apps/web/scripts/vercel-build.sh), and locally with `pnpm --filter
 * @shelfwise/api model:download`. Re-running is cheap: files already there aren't
 * fetched again.
 *
 * Plain Node (type stripping), no build step: it runs before or without `nest build`.
 */
import { env } from "@huggingface/transformers";

import { EMBEDDING_MODEL, loadEmbedder, MODELS_DIR } from "../src/embeddings/embedding-model.ts";

// Allowed to download, even in a build that runs with NODE_ENV=production (Vercel's).
console.log(`Fetching ${EMBEDDING_MODEL.id} (${EMBEDDING_MODEL.dtype}) into ${MODELS_DIR}`);
await loadEmbedder(false);

// Now the production setting: no network. If this fails, something wasn't saved.
const embed = await loadEmbedder(true);
if (env.allowRemoteModels) throw new Error("The offline check must not download");
const [vector] = await embed(["ein spannender Krimi unter 12 Euro"]);
if (vector?.length !== EMBEDDING_MODEL.dimensions) {
  throw new Error(`Expected ${EMBEDDING_MODEL.dimensions} dimensions, got ${vector?.length}`);
}
console.log(`OK: loads offline and returns ${vector.length}-dimension vectors.`);

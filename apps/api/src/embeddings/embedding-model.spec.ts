import { existsSync } from "node:fs";
import { join } from "node:path";

import { type Embed, EMBEDDING_MODEL, loadEmbedder, MODELS_DIR } from "./embedding-model.js";

const downloaded = existsSync(join(MODELS_DIR, EMBEDDING_MODEL.id, "onnx", "model_quantized.onnx"));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

// Needs the model files (`pnpm --filter @shelfwise/api model:download`); skipped without.
describe.skipIf(!downloaded)("embedding model (offline)", () => {
  let embed: Embed;
  beforeAll(async () => {
    process.env.NODE_ENV = "production"; // no downloads allowed: the files must be there
    embed = await loadEmbedder();
  }, 60_000);

  it("returns 384-dimension unit vectors", async () => {
    const [v] = await embed(["A cozy mystery set in winter"]);
    expect(v).toHaveLength(EMBEDDING_MODEL.dimensions);
    expect(dot(v!, v!)).toBeCloseTo(1, 4);
  });

  it("matches a German query to an English book across languages", async () => {
    const [query, crime, cookbook] = await embed([
      "ein spannender Krimi im Winter",
      "A detective investigates a murder in a snowed-in mountain village.",
      "Fifty quick vegetarian recipes for busy weeknights.",
    ]);
    expect(dot(query!, crime!)).toBeGreaterThan(dot(query!, cookbook!) + 0.1);
  });
});

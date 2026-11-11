import { existsSync } from "node:fs";
import { join } from "node:path";

import { TransformersEmbeddingService } from "./embedding.service.js";
import { MODELS_DIR } from "./embedding-model.js";
import { EMBEDDING_MODEL } from "./model-id.js";

const downloaded = existsSync(join(MODELS_DIR, EMBEDDING_MODEL.id, "onnx", "model_quantized.onnx"));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

/**
 * The default provider end to end, through EmbeddingService, offline (production mode
 * forbids downloads, so this only passes from the bundled files). Skipped without them:
 * `pnpm --filter @shelfwise/api model:download`.
 */
describe.skipIf(!downloaded)("TransformersEmbeddingService (real model, offline)", () => {
  const service = new TransformersEmbeddingService();
  const previous = process.env.NODE_ENV;
  beforeAll(() => {
    process.env.NODE_ENV = "production";
  });
  afterAll(() => {
    process.env.NODE_ENV = previous;
  });

  it("embeds English and German books and queries into one space", async () => {
    const [deQuery, enQuery, crime, cookbook, deCrime] = await service.embed([
      "ein spannender Krimi im Winter",
      "a gripping winter crime novel",
      "A detective investigates a murder in a snowed-in mountain village.",
      "Fifty quick vegetarian recipes for busy weeknights.",
      "Eine Kommissarin ermittelt in einem eingeschneiten Bergdorf in einem Mordfall.",
    ]);
    for (const v of [deQuery, enQuery, crime, cookbook, deCrime])
      expect(dot(v!, v!)).toBeCloseTo(1, 4);
    // German query → English book, English query → German book.
    expect(dot(deQuery!, crime!)).toBeGreaterThan(dot(deQuery!, cookbook!) + 0.1);
    expect(dot(enQuery!, deCrime!)).toBeGreaterThan(dot(enQuery!, cookbook!) + 0.1);
  }, 60_000);

  it("reads only the first 128 tokens, so a longer tail changes nothing", async () => {
    const long = "A detective investigates a murder in a snowed-in mountain village. ".repeat(30);
    const [a, b, short] = await service.embed([
      long,
      `${long} Fifty quick vegetarian recipes for busy weeknights.`,
      "A detective investigates a murder.",
    ]);
    expect(dot(a!, b!)).toBeCloseTo(1, 5);
    expect(dot(a!, short!)).toBeLessThan(0.999);
  }, 60_000);
});

import type { AppConfig } from "../config/config.module.js";
import { EmbeddingService, normalize, TransformersEmbeddingService } from "./embedding.service.js";
import { EMBEDDING_MODEL_KEY } from "./model-id.js";

const loader = vi.hoisted(() => ({ loadEmbedder: vi.fn() }));
vi.mock("./embedding-model.ts", () => loader);

/** A provider swapped in, e.g. for tests: what any implementation must satisfy. */
class FakeEmbeddings extends EmbeddingService {
  readonly model = "fake/model";
  readonly dimensions = 3;
  constructor(private readonly output: (texts: string[]) => number[][]) {
    super();
  }
  protected embedBatch(texts: string[]) {
    return Promise.resolve(this.output(texts));
  }
}

describe("EmbeddingService contract", () => {
  it("returns one unit-length vector per text, in order, whatever the provider returns", async () => {
    const fake = new FakeEmbeddings((texts) => texts.map((_, i) => [3 * (i + 1), 4 * (i + 1), 0]));
    expect(await fake.embed(["a", "b"])).toEqual([
      [0.6, 0.8, 0],
      [0.6, 0.8, 0],
    ]);
  });

  it.each([
    ["a zero vector", [0, 0, 0]],
    ["NaN", [Number.NaN, 1, 0]],
  ])("rejects %s, which can't be normalized", async (_why, vector) => {
    await expect(new FakeEmbeddings(() => [vector]).embed(["a"])).rejects.toThrow("fake/model");
  });

  it("normalize keeps the direction and makes the length 1", () => {
    const v = normalize([1, 2, 2]);
    expect(v).toEqual([1 / 3, 2 / 3, 2 / 3]);
    expect(Math.hypot(...v)).toBeCloseTo(1, 12);
  });

  it("skips the provider for no texts", async () => {
    const output = vi.fn(() => []);
    expect(await new FakeEmbeddings(output).embed([])).toEqual([]);
    expect(output).not.toHaveBeenCalled();
  });

  it.each([
    ["too few vectors", () => [[1, 0, 0]]],
    [
      "wrong dimensions",
      () => [
        [1, 0],
        [0, 1],
      ],
    ],
  ])("rejects a provider that returns %s", async (_why, output) => {
    await expect(new FakeEmbeddings(output).embed(["a", "b"])).rejects.toThrow("fake/model");
  });
});

describe("TransformersEmbeddingService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is the bundled multilingual model", () => {
    const service = new TransformersEmbeddingService();
    expect(service.model).toBe(EMBEDDING_MODEL_KEY);
    expect(service.model).toBe("Xenova/paraphrase-multilingual-MiniLM-L12-v2@128");
    expect(service.dimensions).toBe(384);
  });

  it("loads the model on first use, once, then reuses it", async () => {
    const embed = vi.fn((texts: string[]) =>
      Promise.resolve(texts.map(() => Array<number>(384).fill(1))),
    );
    loader.loadEmbedder.mockResolvedValue(embed);
    const service = new TransformersEmbeddingService();
    expect(loader.loadEmbedder).not.toHaveBeenCalled();
    await Promise.all([service.embed(["a"]), service.embed(["b", "c"])]);
    expect(loader.loadEmbedder).toHaveBeenCalledTimes(1);
    expect(embed).toHaveBeenCalledTimes(2);
  });

  it("retries a failed load on the next call", async () => {
    loader.loadEmbedder
      .mockRejectedValueOnce(new Error("model files missing"))
      .mockResolvedValue((texts: string[]) =>
        Promise.resolve(texts.map(() => Array<number>(384).fill(1))),
      );
    const service = new TransformersEmbeddingService();
    await expect(service.embed(["a"])).rejects.toThrow("model files missing");
    await expect(service.embed(["a"])).resolves.toHaveLength(1);
  });

  it("starts loading at boot, outside tests, without blocking it", async () => {
    let resolve!: (embed: unknown) => void;
    loader.loadEmbedder.mockReturnValue(new Promise((r) => (resolve = r)));
    const service = new TransformersEmbeddingService({
      env: { NODE_ENV: "production" },
    } as AppConfig);
    expect(service.onApplicationBootstrap()).toBeUndefined(); // returns at once
    await vi.waitFor(() => expect(loader.loadEmbedder).toHaveBeenCalledTimes(1));
    resolve((texts: string[]) => Promise.resolve(texts.map(() => Array<number>(384).fill(1))));
    await service.embed(["a"]);
    expect(loader.loadEmbedder).toHaveBeenCalledTimes(1); // the boot load was reused
  });

  it("doesn't preload in tests, and a failed boot load doesn't crash", async () => {
    new TransformersEmbeddingService({
      env: { NODE_ENV: "test" },
    } as AppConfig).onApplicationBootstrap();
    await Promise.resolve();
    expect(loader.loadEmbedder).not.toHaveBeenCalled();

    loader.loadEmbedder.mockRejectedValue(new Error("model files missing"));
    new TransformersEmbeddingService({
      env: { NODE_ENV: "production" },
    } as AppConfig).onApplicationBootstrap();
    await vi.waitFor(() => expect(loader.loadEmbedder).toHaveBeenCalled());
  });
});

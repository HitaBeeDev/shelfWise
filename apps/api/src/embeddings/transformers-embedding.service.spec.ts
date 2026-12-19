import type { AppConfig } from "../config/config.module.js";
import { EMBEDDING_MODEL_KEY } from "./model-id.js";
import { TransformersEmbeddingService } from "./transformers-embedding.service.js";

const loader = vi.hoisted(() => ({ loadEmbedder: vi.fn() }));
vi.mock("./embedding-model.ts", () => loader);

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
    expect(service.onApplicationBootstrap()).toBeUndefined();
    await vi.waitFor(() => expect(loader.loadEmbedder).toHaveBeenCalledTimes(1));
    resolve((texts: string[]) => Promise.resolve(texts.map(() => Array<number>(384).fill(1))));
    await service.embed(["a"]);
    expect(loader.loadEmbedder).toHaveBeenCalledTimes(1);
  });

  it("doesn't preload on a serverless deployment", async () => {
    new TransformersEmbeddingService({
      env: { NODE_ENV: "production", JOBS_INLINE: true },
    } as AppConfig).onApplicationBootstrap();
    await Promise.resolve();
    expect(loader.loadEmbedder).not.toHaveBeenCalled();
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

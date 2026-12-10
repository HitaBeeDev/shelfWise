import { EmbeddingService, normalize } from "./embedding.service.js";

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

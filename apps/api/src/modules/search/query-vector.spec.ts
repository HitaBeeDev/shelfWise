import type { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { blendQueryVector, LIKE_WEIGHT, parseVector } from "./query-vector.js";
import { QueryVectorService } from "./query-vector.service.js";

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

describe("blendQueryVector", () => {
  const hobbit = [1, 0, 0];
  const adults = [0, 1, 0];

  it("uses the book's vector alone when there is no other text", () => {
    expect(blendQueryVector(hobbit, null)).toEqual(hobbit);
  });

  it("leans toward the book, nudged by the text, and stays unit length", () => {
    const v = blendQueryVector(hobbit, adults);
    expect(Math.hypot(...v)).toBeCloseTo(1, 12);
    expect(dot(v, hobbit)).toBeGreaterThan(dot(v, adults));
    expect(v[1]! / v[0]!).toBeCloseTo((1 - LIKE_WEIGHT) / LIKE_WEIGHT, 12);
  });

  it("refuses vectors of different sizes", () => {
    expect(() => blendQueryVector([1, 0], [1, 0, 0])).toThrow("dimensions");
  });

  it("parses pgvector's text form", () => {
    expect(parseVector("[0.5,-0.25,1]")).toEqual([0.5, -0.25, 1]);
    expect(() => parseVector('["a"]')).toThrow();
  });
});

describe("QueryVectorService", () => {
  const queryRaw = vi.fn();
  const embed = vi.fn((texts: string[]) => Promise.resolve(texts.map(() => [0, 1, 0])));
  const service = new QueryVectorService(
    { $queryRaw: queryRaw } as unknown as PrismaService,
    { model: "m@128", embed } as unknown as EmbeddingService,
  );
  const hobbitRow = {
    id: "p1",
    slug: "the-hobbit-paperback",
    title: "The Hobbit",
    author_names: "J. R. R. Tolkien",
    work_id: "w1",
    embedding: "[1,0,0]",
    author_id: "a1",
  };

  beforeEach(() => vi.clearAllMocks());

  it("uses X's stored vector, blended with the rest, and excludes X's work", async () => {
    queryRaw.mockResolvedValueOnce([hobbitRow]).mockResolvedValueOnce([]);
    const result = await service.build({ likeText: "Hobit", semanticText: "for adults" });
    expect(result.likeBook).toEqual({
      id: "p1",
      slug: "the-hobbit-paperback",
      title: "The Hobbit",
      authorNames: "J. R. R. Tolkien",
      workId: "w1",
      authorId: "a1",
    });
    expect(result.excludeWorkIds).toEqual(["w1"]);
    expect(result.vector).toEqual(blendQueryVector([1, 0, 0], [0, 1, 0]));
    expect(embed).toHaveBeenCalledWith(["for adults"]); // never the title: X's own vector is used
    // Typo-tolerant match on the edition's and the work's title, current model only, as
    // bound parameters (search-like.e2e checks the matching itself against Postgres).
    const [sql, ...params] = queryRaw.mock.calls[0]! as [TemplateStringsArray, ...unknown[]];
    expect(sql.join("?")).toContain("strict_word_similarity(?, p.title)");
    expect(sql.join("?")).toContain("strict_word_similarity(?, w.title)");
    expect(params).toEqual(expect.arrayContaining(["Hobit", "m@128"]) as unknown[]);
  });

  it("also excludes every other work with an edition titled exactly like X", async () => {
    // Open Library files a German "Der Herr der Ringe" under the English LOTR work too.
    queryRaw.mockResolvedValueOnce([hobbitRow]).mockResolvedValueOnce([{ work_id: "w2" }]);
    const result = await service.build({ likeText: "The Hobbit", semanticText: "" });
    expect(result.excludeWorkIds).toEqual(["w1", "w2"]);
    const [sql, ...params] = queryRaw.mock.calls[1]! as [TemplateStringsArray, ...unknown[]];
    expect(sql.join("?")).toContain("lower(p.title) = lower(");
    expect(params).toEqual(["The Hobbit", "w1"]);
  });

  it("uses X's vector as is when nothing else was typed (no embedding call)", async () => {
    queryRaw.mockResolvedValue([hobbitRow]);
    const result = await service.build({ likeText: "The Hobbit", semanticText: "" });
    expect(result.vector).toEqual([1, 0, 0]);
    expect(embed).not.toHaveBeenCalled();
  });

  it("embeds the words when no title matches, and excludes nothing", async () => {
    queryRaw.mockResolvedValue([]);
    const result = await service.build({ likeText: "Agatha Christie", semanticText: "cozy" });
    expect(embed).toHaveBeenCalledWith(["Agatha Christie cozy"]);
    expect(result).toEqual({ vector: [0, 1, 0], likeBook: null, excludeWorkIds: [] });
  });

  it("has no vector for a filters-only query", async () => {
    expect(await service.build({ semanticText: "" })).toEqual({
      vector: null,
      likeBook: null,
      excludeWorkIds: [],
    });
    expect(queryRaw).not.toHaveBeenCalled();
    expect(embed).not.toHaveBeenCalled();
  });
});

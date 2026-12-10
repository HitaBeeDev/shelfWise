import type { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { LikeBookFinder } from "./like-book.service.js";
import { blendQueryVector } from "./query-vector.js";
import { QueryVectorService } from "./query-vector.service.js";

describe("QueryVectorService", () => {
  const queryRaw = vi.fn();
  const embed = vi.fn((texts: string[]) => Promise.resolve(texts.map(() => [0, 1, 0])));
  const embeddings = { model: "m@128", embed } as unknown as EmbeddingService;
  const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
  const service = new QueryVectorService(
    prisma,
    new LikeBookFinder(prisma, embeddings),
    embeddings,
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

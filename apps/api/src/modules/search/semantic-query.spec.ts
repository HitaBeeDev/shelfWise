import type { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { LikeBookFinder } from "./like-book.service.js";
import { parseQuery } from "./parse-query.js";
import { QueryVectorService } from "./query-vector.service.js";

/*
 * The text left after parseQuery() is exactly what gets embedded: no prices, no "in German".
 */
describe("remaining text → semantic query", () => {
  const embed = vi.fn((texts: string[]) => Promise.resolve(texts.map(() => [1, 0])));
  const queryRaw = vi.fn().mockResolvedValue([]);
  const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
  const embeddings = { model: "m", embed } as unknown as EmbeddingService;
  const service = new QueryVectorService(
    prisma,
    new LikeBookFinder(prisma, embeddings),
    embeddings,
  );

  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["a cozy mystery under €15", "cozy"],
    ["a cozy mystery set in winter under €15 in German, paperback", "cozy set in winter"],
    ["ein gemütlicher Krimi im Winter unter 12 Euro auf Deutsch", "gemütlicher im Winter"],
    ["I'm looking for a thriller set in Tokyo, under 300 pages", "set in Tokyo"],
    ["Bücher über Trauer und Gärten, gebunden, als Geschenk", "über Trauer und Gärten"],
  ])("%j embeds only %j", async (q, semantic) => {
    const parse = parseQuery(q);
    expect(parse.semanticText).toBe(semantic);
    await service.build(parse);
    expect(embed).toHaveBeenCalledWith([semantic]);
  });

  it("embeds the rest of a 'like X' query: 'for adults'", async () => {
    queryRaw.mockResolvedValueOnce([
      {
        id: "p",
        slug: "s",
        title: "The Hobbit",
        author_names: "",
        work_id: "w",
        embedding: "[0,1]",
      },
    ]);
    await service.build(parseQuery("books like The Hobbit but for adults"));
    expect(embed).toHaveBeenCalledWith(["for adults"]);
  });

  it("embeds nothing for a query that is only constraints", async () => {
    const parse = parseQuery("Krimis unter 12 Euro auf Deutsch, Taschenbuch");
    expect(parse.semanticText).toBe("");
    expect((await service.build(parse)).vector).toBeNull();
    expect(embed).not.toHaveBeenCalled();
  });
});

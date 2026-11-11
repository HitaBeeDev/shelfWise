import { buildGenreTree } from "./genres.service.js";

describe("genre tree", () => {
  const g = (id: string, name: string, parentId: string | null = null) => ({
    id,
    slug: id,
    name,
    parentId,
  });

  it("nests children by name and rolls their counts into the parent", () => {
    const tree = buildGenreTree(
      [
        g("mystery", "Mystery", "fiction"),
        g("poetry", "Poetry"),
        g("fiction", "Fiction"),
        g("classics", "Classics", "fiction"),
      ],
      new Map([
        ["fiction", 2],
        ["mystery", 3],
        ["classics", 1],
      ]),
    );
    expect(tree).toEqual([
      {
        ...g("fiction", "Fiction"),
        bookCount: 6,
        children: [
          { ...g("classics", "Classics", "fiction"), bookCount: 1 },
          { ...g("mystery", "Mystery", "fiction"), bookCount: 3 },
        ],
      },
      { ...g("poetry", "Poetry"), bookCount: 0, children: [] },
    ]);
  });
});

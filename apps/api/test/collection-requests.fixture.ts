import request from "supertest";

type Body = Record<string, unknown>;

export function collectionRequests(
  api: () => ReturnType<typeof request>,
  tag: string,
  books: { id: string; slug: string }[],
  collectionIds: string[],
) {
  const input = (over: Body = {}): Body => ({
    kind: "STAFF_PICKS",
    title: `Picks ${tag}`,
    slug: `picks-${tag}`,
    description: "",
    startsOn: "",
    endsOn: "",
    books: [
      { productId: books[1]!.id, note: "  Second first. " },
      { productId: books[0]!.id, note: "" },
      { productId: books[3]!.id, note: "" },
    ],
    ...over,
  });
  const create = async (over: Body = {}) => {
    const res = await api().post("/api/v1/admin/collections").send(input(over)).expect(201);
    const body = res.body as { id: string };
    collectionIds.push(body.id);
    return res.body as {
      id: string;
      live: boolean;
      books: { book: { slug: string; isActive: boolean }; note: string | null }[];
    };
  };

  return { input, create };
}

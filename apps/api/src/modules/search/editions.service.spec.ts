import { dune, hobbitHc, hobbitPb } from "./editions.fixture.js";
import { SearchEditionsService } from "./editions.service.js";

describe("SearchEditionsService", () => {
  it("loads the hits' works in one query and splits matched from siblings", async () => {
    const findMany = vi.fn().mockResolvedValue([hobbitPb, hobbitHc, dune]);
    const service = new SearchEditionsService({
      product: { findMany },
    } as unknown as ConstructorParameters<typeof SearchEditionsService>[0]);
    const { matched, editionsByWork } = await service.load(["hobbit-pb", "dune-pb"]);
    expect([...matched.keys()]).toEqual(["hobbit-pb", "dune-pb"]);
    expect(editionsByWork.get("hobbit")).toEqual([hobbitPb, hobbitHc]);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0]![0]).toMatchObject({
      where: {
        isActive: true,
        work: { editions: { some: { id: { in: ["hobbit-pb", "dune-pb"] } } } },
      },
    });
    findMany.mockClear();
    await service.load([]);
    expect(findMany).not.toHaveBeenCalled();
  });
});

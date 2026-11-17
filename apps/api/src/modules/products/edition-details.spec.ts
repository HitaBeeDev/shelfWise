import { editionDetailsData, toEditionDetails } from "./edition-details.js";

const columns = {
  editionFeatures: [],
  heightMm: null,
  widthMm: null,
  depthMm: null,
  weightGrams: null,
  readingAgeMin: null,
};

describe("edition details mapping", () => {
  it("passes a valid table of contents through", () => {
    const toc = [
      { level: 0, label: "I", title: "An Unexpected Party", page: "1" },
      { level: 0, label: null, title: "Roast Mutton", page: null },
    ];
    expect(toEditionDetails({ ...columns, tableOfContents: toc }).tableOfContents).toEqual(toc);
  });

  it("drops a stored table of contents that no longer fits, rather than failing the page", () => {
    const bad = [{ level: 7, title: "" }];
    expect(toEditionDetails({ ...columns, tableOfContents: bad }).tableOfContents).toEqual([]);
    expect(toEditionDetails({ ...columns, tableOfContents: null }).tableOfContents).toEqual([]);
  });

  it("joins the size columns, and a partial update writes only what it names", () => {
    expect(
      toEditionDetails({
        ...columns,
        heightMm: 210,
        widthMm: 135,
        depthMm: 30,
        tableOfContents: [],
      }).dimensions,
    ).toEqual({ heightMm: 210, widthMm: 135, depthMm: 30 });
    expect(editionDetailsData({ weightGrams: 480 })).toEqual({ weightGrams: 480 });
    expect(editionDetailsData({ dimensions: null })).toEqual({
      heightMm: null,
      widthMm: null,
      depthMm: null,
    });
  });
});

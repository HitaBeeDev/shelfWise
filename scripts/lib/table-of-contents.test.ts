import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { tableOfContentsOf } from "./table-of-contents.ts";

describe("tableOfContentsOf (real catalog records)", () => {
  it("keeps chapters with labels and page numbers (The Hobbit)", () => {
    assert.deepEqual(
      tableOfContentsOf([
        { level: 0, label: "I", title: "An Unexpected Party", pagenum: "1" },
        { level: 0, label: "II", title: "Roast Mutton", pagenum: "25" },
      ]),
      [
        { level: 0, label: "I", title: "An Unexpected Party", page: "1" },
        { level: 0, label: "II", title: "Roast Mutton", page: "25" },
      ],
    );
  });

  it("drops cataloguers' trailing dashes (1984)", () => {
    assert.deepEqual(
      tableOfContentsOf([
        { title: "Thoughtcrime --", level: 0 },
        { title: "The spies --", level: 0 },
      ]).map((e) => e.title),
      ["Thoughtcrime", "The spies"],
    );
  });

  it("splits parts joined with ' ; ' into their own lines ('Salem's Lot)", () => {
    const toc = tableOfContentsOf([
      { level: 0, title: "Introduction --" },
      { level: 0, title: "Salem's lot. Prologue ; Part 1: The Marsten House ; Epilogue --" },
    ]);
    assert.deepEqual(
      toc.map((e) => e.title),
      ["Introduction", "Salem's lot. Prologue", "Part 1: The Marsten House", "Epilogue"],
    );
  });

  it("starts nesting at 0, whatever the record starts at (House of Leaves, The Tao of Physics)", () => {
    const toc = tableOfContentsOf([
      { level: 1, label: "", title: "Foreward", pagenum: "vii" },
      { level: 2, label: "1", title: "Modern Physics", pagenum: "3" },
    ]);
    assert.deepEqual(
      toc.map((e) => [e.level, e.label, e.page]),
      [
        [0, null, "vii"],
        [1, "1", "3"],
      ],
    );
  });

  it("uses the label as the title when there is only a label (Der Astronaut)", () => {
    assert.deepEqual(
      tableOfContentsOf([
        { level: 0, label: "Kapitel 1", title: "", pagenum: "9" },
        { level: 0, label: "Kapitel 2", title: "", pagenum: "29" },
      ]),
      [
        { level: 0, label: null, title: "Kapitel 1", page: "9" },
        { level: 0, label: null, title: "Kapitel 2", page: "29" },
      ],
    );
  });

  it("drops a subject list typed into the field, and a single line (Smile)", () => {
    assert.deepEqual(
      tableOfContentsOf([
        {
          level: 0,
          title: "1.youth dental care.2.girls dental care.3.self esteem in adolescence.",
        },
        { level: 0, title: "Chapter one" },
      ]),
      [],
    );
    assert.deepEqual(tableOfContentsOf([{ level: 0, title: "Only one line" }]), []);
    assert.deepEqual(tableOfContentsOf(undefined), []);
  });
});

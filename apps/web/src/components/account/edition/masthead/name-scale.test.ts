import { expect, it } from "vitest";

import { nameScale } from "./name-scale";

it("steps long names down so they never overflow", () => {
  expect(nameScale("Ana")).toBe("text-[1.06em]");
  expect(nameScale("Maximilianus")).toBe("text-[0.78em]");
  expect(nameScale("Wolfeschlegelsteinhausen")).toBe("text-[0.58em]");
});

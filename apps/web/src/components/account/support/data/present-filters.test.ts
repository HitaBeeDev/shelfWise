import { expect, it } from "vitest";

import { presentFilters } from "./present-filters";

const values = (statuses: ("OPEN" | "ANSWERED" | "CLOSED")[]) =>
  presentFilters(statuses.map((status) => ({ status }))).map((filter) => filter.value);

it("always offers ALL, even with no requests", () => {
  expect(values([])).toEqual(["ALL"]);
});

it("offers only the statuses that occur, in the fixed order", () => {
  expect(values(["CLOSED", "OPEN", "CLOSED"])).toEqual(["ALL", "OPEN", "CLOSED"]);
});

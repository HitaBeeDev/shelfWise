import { expect, it } from "vitest";

import { requestsIn } from "./requests-in";

const requests = [
  { id: "1", status: "OPEN" as const },
  { id: "2", status: "CLOSED" as const },
  { id: "3", status: "OPEN" as const },
];

it("returns the same list for ALL", () => {
  expect(requestsIn(requests, "ALL")).toBe(requests);
});

it("keeps only requests with the chosen status, in order", () => {
  expect(requestsIn(requests, "OPEN").map((request) => request.id)).toEqual(["1", "3"]);
  expect(requestsIn(requests, "ANSWERED")).toEqual([]);
});

import { expect, it } from "vitest";

import { initials } from "./initials";

it("takes the first and last name's initials, ignoring dots and hyphens", () => {
  expect(initials("J.R.R. Tolkien")).toBe("JT");
  expect(initials("Gabriel García Márquez")).toBe("GM");
  expect(initials("Colette")).toBe("C");
  expect(initials("Jean-Paul Sartre")).toBe("JS");
});

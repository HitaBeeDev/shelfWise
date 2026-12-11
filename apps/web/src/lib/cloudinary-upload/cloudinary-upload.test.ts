import { describe, expect, it } from "vitest";

import { coverFileProblem } from "./cover-file-problem";

const rules = { allowedFormats: ["jpg", "png", "webp"], maxFileSizeBytes: 5 * 1024 * 1024 };

describe("coverFileProblem", () => {
  it("accepts allowed images under the limit", () => {
    expect(coverFileProblem({ type: "image/jpeg", size: 400_000 }, rules)).toBeNull();
    expect(
      coverFileProblem({ type: "image/webp", size: rules.maxFileSizeBytes }, rules),
    ).toBeNull();
  });

  it("names the allowed formats for anything else", () => {
    expect(coverFileProblem({ type: "image/gif", size: 1 }, rules)).toBe(
      "Use a JPG, PNG or WEBP image.",
    );
    expect(coverFileProblem({ type: "application/pdf", size: 1 }, rules)).toBe(
      "Use a JPG, PNG or WEBP image.",
    );
    // Known type, but this signature doesn't allow it.
    expect(
      coverFileProblem({ type: "image/png", size: 1 }, { ...rules, allowedFormats: ["jpg"] }),
    ).toBe("Use a JPG image.");
  });

  it("says how big the file is and what the limit is", () => {
    expect(coverFileProblem({ type: "image/png", size: 7.5 * 1024 * 1024 }, rules)).toBe(
      "The image is 7.5 MB; the limit is 5 MB.",
    );
  });
});

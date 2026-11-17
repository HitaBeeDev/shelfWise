import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CoverZoom } from "./CoverZoom";

const html = (cover: { coverId: number | null; coverUrl: string | null }) =>
  renderToStaticMarkup(
    createElement(CoverZoom, {
      title: "The Awakening",
      authorNames: "Kate Chopin",
      genreSlug: "literary",
      ...cover,
    }),
  );

describe("CoverZoom (CHECKLIST 25.1)", () => {
  it("★ makes a real cover a button that opens the large one", () => {
    const out = html({ coverId: 8231856, coverUrl: null });
    expect(out).toContain('aria-label="Enlarge the cover of The Awakening"');
    expect(out).toContain('aria-haspopup="dialog"');
    expect(out).toContain("<dialog");
  });

  it("works for a custom (uploaded) cover too", () => {
    expect(html({ coverId: null, coverUrl: "https://res.cloudinary.com/x/cover.jpg" })).toContain(
      "Enlarge the cover",
    );
  });

  it("leaves the typographic fallback alone: nothing to enlarge", () => {
    const out = html({ coverId: null, coverUrl: null });
    expect(out).not.toContain("Enlarge");
    expect(out).not.toContain("<dialog");
  });
});

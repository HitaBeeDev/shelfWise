import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EditorialReviews } from "../EditorialReviews";
import { AwardHighlight } from "./AwardHighlight";
import { Awards } from "./Awards";

const hugo = { name: "Hugo Award for Best Novel", result: "won" as const, year: 1986 };
const locus = { name: "Locus Award", result: "nominated" as const, year: null };

describe("awards and press on the book page (CHECKLIST 25.1)", () => {
  it("shows nothing without awards or quotes", () => {
    expect(renderToStaticMarkup(createElement(Awards, { awards: [] }))).toBe("");
    expect(renderToStaticMarkup(createElement(AwardHighlight, { awards: [] }))).toBe("");
    expect(renderToStaticMarkup(createElement(EditorialReviews, { reviews: [] }))).toBe("");
  });

  it("★ highlights the top award and lists wins apart from shortlists", () => {
    const highlight = renderToStaticMarkup(
      createElement(AwardHighlight, { awards: [hugo, locus] }),
    );
    expect(highlight).toContain('href="#awards-heading"');
    expect(highlight).toContain("Winner of the ");
    expect(highlight).toContain("Hugo Award for Best Novel, 1986");
    expect(highlight).toContain("1 more");
    expect(renderToStaticMarkup(createElement(AwardHighlight, { awards: [locus] }))).toContain(
      "Shortlisted for the ",
    );

    const list = renderToStaticMarkup(createElement(Awards, { awards: [hugo, locus] }));
    expect(list.indexOf(">Won<")).toBeLessThan(list.indexOf("Hugo"));
    expect(list.indexOf("Shortlisted / nominated")).toBeLessThan(list.indexOf("Locus"));
    expect(list).toContain("wikidata.org");
  });

  it("★ quotes with the source named, linked only when there's a link", () => {
    const html = renderToStaticMarkup(
      createElement(EditorialReviews, {
        lang: "de",
        reviews: [
          { quote: "Ein Meisterwerk.", source: "Die Zeit", url: "https://www.zeit.de/x" },
          { quote: "Packend.", source: "FAZ", url: null },
        ],
      }),
    );
    expect(html).toContain('<blockquote lang="de"');
    expect(html).toContain("“Ein Meisterwerk.”");
    expect(html).toMatch(
      /href="https:\/\/www\.zeit\.de\/x"[^>]*rel="noopener noreferrer nofollow"/,
    );
    expect(html).toContain('<cite class="not-italic">FAZ</cite>');
    expect(html.match(/<a /g)).toHaveLength(1);
  });
});

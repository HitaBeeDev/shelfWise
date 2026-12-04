import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { localizeMessage } from "../errors";
import { localizeSearchText } from "../search-text";
import { account } from "./areas/account";
import { auth } from "./areas/auth";
import { book } from "./areas/book";
import { cart } from "./areas/cart";
import { catalog } from "./areas/catalog";
import { catalogSearch } from "./areas/catalog-search";
import { checkout } from "./areas/checkout";
import { common } from "./areas/common";
import { legal } from "./areas/legal";
import { payment } from "./areas/payment";
import { shelf } from "./areas/shelf";
import { shop } from "./areas/shop";
import { support } from "./areas/support";
import { de } from "./de";
import type { Pair } from "./define";
import { en } from "./en";
import { getT, richText } from "./index";

const AREAS = {
  account,
  auth,
  book,
  cart,
  catalog,
  catalogSearch,
  checkout,
  common,
  legal,
  payment,
  shelf,
  shop,
  support,
};

/** `{name}` placeholders and `<tag>` names, sorted, so both languages can be compared. */
const slots = (text: string) =>
  [...text.matchAll(/\{(\w+)\}|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort();

describe("the dictionaries", () => {
  it("never define a key twice (a later area would silently win)", () => {
    const seen = new Map<string, string>(Object.keys(en).map((key) => [key, "en.ts"]));
    for (const [name, area] of Object.entries(AREAS)) {
      for (const key of Object.keys(area)) {
        expect(seen.get(key), `${key} is in ${seen.get(key)} and ${name}`).toBeUndefined();
        seen.set(key, name);
      }
    }
  });

  it("give German the same placeholders and tags as English", () => {
    for (const [key, text] of Object.entries(en)) {
      expect(slots(de[key as keyof typeof de]), key).toEqual(slots(text));
    }
    for (const area of Object.values(AREAS)) {
      for (const [key, [english, german]] of Object.entries(area as Record<string, Pair>)) {
        expect(slots(german), key).toEqual(slots(english));
      }
    }
  });

  it("translate in both languages and fill the placeholders", () => {
    expect(getT("en")("catalog.count.other", { count: 3 })).toBe("3 books");
    expect(getT("de")("catalog.count.other", { count: 3 })).toBe("3 Bücher");
    expect(getT("de")("orderStatus.SHIPPED")).toBe("Versendet");
  });
});

describe("richText", () => {
  it("puts each tagged part inside its element and keeps the rest as text", () => {
    const html = renderToStaticMarkup(
      createElement(
        "p",
        null,
        richText("<link>Sign in</link> to write about <b>Dune</b>.", {
          link: createElement("a", { href: "/auth/signin" }),
          b: (chunk) => createElement("strong", null, chunk),
        }),
      ),
    );
    expect(html).toBe(
      '<p><a href="/auth/signin">Sign in</a> to write about <strong>Dune</strong>.</p>',
    );
  });

  it("shows the text of a tag nobody passed an element for", () => {
    const html = renderToStaticMarkup(createElement("p", null, richText("a <x>b</x> c", {})));
    expect(html).toBe("<p>a b c</p>");
  });
});

describe("messages that arrive in English", () => {
  it("translate known API and validation messages on German pages, keep unknown ones", () => {
    expect(localizeMessage("de", "This field is required.")).toBe("Dieses Feld ist erforderlich.");
    expect(localizeMessage("de", "Use at least 8 characters.")).toBe(
      "Verwende mindestens 8 Zeichen.",
    );
    expect(localizeMessage("de", "Something brand new.")).toBe("Something brand new.");
    expect(localizeMessage("en", "This field is required.")).toBe("This field is required.");
  });

  it("translate search chips and match reasons, keeping their case", () => {
    expect(localizeSearchText("de", "Under €15")).toBe("Unter 15 €");
    expect(localizeSearchText("de", "under €12.5")).toBe("unter 12,50 €");
    expect(localizeSearchText("de", "In German")).toBe("Auf Deutsch");
    expect(localizeSearchText("de", "well rated")).toBe("gut bewertet");
    expect(localizeSearchText("de", "Under 200 pages")).toBe("Unter 200 Seiten");
    expect(localizeSearchText("en", "Under €15")).toBe("Under 15 €");
    expect(localizeSearchText("en", "€10–€12.5")).toBe("10 €–12,50 €");
    expect(localizeSearchText("en", "In German")).toBe("In German");
  });
});

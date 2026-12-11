import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { homeGraph } from "./home-graph";
import { HomeJsonLd } from "./HomeJsonLd";

interface Site {
  "@type": string;
  url: string;
  inLanguage: string;
  publisher: unknown;
  potentialAction: { target: { urlTemplate: string } };
}
interface Shop {
  "@type": string[];
  areaServed: { name: string }[];
  hasMerchantReturnPolicy: unknown;
}

const nodes = (lang: "en" | "de") => {
  const [site, shop] = homeGraph(lang)["@graph"];
  return { site: site as unknown as Site, shop: shop as unknown as Shop };
};

describe("home page JSON-LD", () => {
  it("describes the WebSite with a SearchAction on /search?q=", () => {
    const { site } = nodes("en");
    expect(site["@type"]).toBe("WebSite");
    expect(site.potentialAction).toEqual({
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    });
    expect(site.publisher).toEqual({ "@id": `${SITE_URL}/#organization` });
  });

  it("points German pages at the German search", () => {
    const { site } = nodes("de");
    expect(site.inLanguage).toBe("de");
    expect(site.url).toBe(`${SITE_URL}/de`);
    expect(site.potentialAction.target.urlTemplate).toBe(
      `${SITE_URL}/de/search?q={search_term_string}`,
    );
  });

  it("describes the shop: where it ships, its returns, no private address", () => {
    const { shop } = nodes("en");
    expect(shop["@type"]).toEqual(["Organization", "OnlineStore"]);
    expect(shop.areaServed.map((c) => c.name)).toEqual(["DE", "AT", "CH"]);
    expect(shop.hasMerchantReturnPolicy).toMatchObject({
      merchantReturnDays: 14,
      returnFees: "https://schema.org/ReturnShippingFees",
    });
    expect(shop).not.toHaveProperty("address");
    expect(shop).not.toHaveProperty("email");
  });

  it("renders one script tag of valid JSON", () => {
    const html = renderToStaticMarkup(<HomeJsonLd lang="en" />);
    const json = /<script type="application\/ld\+json">(.*)<\/script>/.exec(html)?.[1];
    expect((JSON.parse(json!) as { "@graph": unknown[] })["@graph"]).toHaveLength(2);
  });
});

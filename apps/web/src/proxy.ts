import { type NextRequest, NextResponse } from "next/server";

import { isBlockedBot } from "@/lib/blocked-bots";

/**
 * The shop's language routing (src/i18n/config.ts). English keeps today's URLs and is
 * served from the `[lang]` route by an internal rewrite (/books → /en/books, invisible to
 * the reader); German URLs carry their prefix (/de/books) and pass straight through.
 * An explicit /en/… URL redirects to its unprefixed form, so each page has one address.
 * The admin panel, API routes, invoices, the design page and static files are untouched
 * (see `config.matcher`).
 *
 * Blocked crawlers get a bare 403 first, on every path but robots.txt, before any page,
 * API call or image is rendered for them.
 */
export function proxy(request: NextRequest) {
  if (isBlockedBot(request.headers.get("user-agent"))) {
    return new NextResponse(null, {
      status: 403,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const { pathname } = request.nextUrl;

  if (pathname === "/de" || pathname.startsWith("/de/")) return NextResponse.next();

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Everything except Next internals, unlocalized areas and files with an extension.
  matcher: [
    "/((?!_next|api|admin|invoice|design|monitoring|.*\\..*).*)",
    // Blocked crawlers also on the API, images and files. Must be a literal: the names
    // repeat src/lib/blocked-bots.ts.
    {
      source: "/((?!robots\\.txt|_next/static).*)",
      has: [
        {
          type: "header",
          key: "user-agent",
          value:
            ".*(?:GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai|meta-externalagent|meta-externalfetcher|meta-webindexer|FacebookBot|CCBot|PerplexityBot|Perplexity-User|Bytespider|TikTokSpider|Amazonbot|Applebot-Extended|Google-Extended|cohere-ai|Diffbot|AI2Bot|YouBot|DuckAssistBot|MistralAI-User|PetalBot|ImagesiftBot|Omgilibot|Timpibot|AhrefsBot|SemrushBot|MJ12bot|DotBot|DataForSeoBot|BLEXBot|SERankingBacklinksBot|Barkrowler|serpstatbot|Scrapy).*",
        },
      ],
    },
  ],
};

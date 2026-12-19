import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "@/proxy";

import { BLOCKED_BOTS, isBlockedBot } from "./blocked-bots";

const visit = (userAgent: string, path = "/books") =>
  proxy(new NextRequest(`http://localhost${path}`, { headers: { "user-agent": userAgent } }));

describe("blocked crawlers", () => {
  it("get a 403 instead of a page, an API answer or an image", () => {
    const gptbot = "Mozilla/5.0; compatible; GPTBot/1.3; +https://openai.com/gptbot";
    const meta =
      "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)";
    for (const path of ["/", "/de/books", "/api/v1/books", "/_next/image"]) {
      expect(visit(gptbot, path).status).toBe(403);
      expect(visit(meta, path).status).toBe(403);
    }
  });

  it("leave readers, search engines and link previews alone", () => {
    for (const userAgent of [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
      "facebookexternalhit/1.1",
      "Slackbot-LinkExpanding 1.0",
    ]) {
      expect(isBlockedBot(userAgent)).toBe(false);
      expect(visit(userAgent).status).toBe(200);
    }
    expect(isBlockedBot(null)).toBe(false);
  });

  it("are the same names in the proxy's literal matcher", () => {
    const rule = config.matcher.find((m) => typeof m === "object");
    const value = typeof rule === "object" ? rule.has[0]?.value : undefined;
    expect(value).toBe(`.*(?:${BLOCKED_BOTS.join("|")}).*`);
  });
});

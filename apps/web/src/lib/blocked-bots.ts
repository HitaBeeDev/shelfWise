/**
 * Crawlers that cost function time and bring no readers: AI training and AI search, SEO
 * indexes and bulk scrapers. Search engines (Google, Bing) and link previews (LinkedIn,
 * Slack, WhatsApp) stay welcome. robots.txt asks these to stay away; src/proxy.ts refuses
 * the ones that come anyway. The proxy's matcher must be a literal, so it repeats the
 * names (blocked-bots.test.ts compares them).
 */
export const BLOCKED_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "meta-externalagent",
  "meta-externalfetcher",
  "meta-webindexer",
  "FacebookBot",
  "CCBot",
  "PerplexityBot",
  "Perplexity-User",
  "Bytespider",
  "TikTokSpider",
  "Amazonbot",
  "Applebot-Extended",
  "Google-Extended",
  "cohere-ai",
  "Diffbot",
  "AI2Bot",
  "YouBot",
  "DuckAssistBot",
  "MistralAI-User",
  "PetalBot",
  "ImagesiftBot",
  "Omgilibot",
  "Timpibot",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "SERankingBacklinksBot",
  "Barkrowler",
  "serpstatbot",
  "Scrapy",
] as const;

const PATTERN = new RegExp(BLOCKED_BOTS.join("|"), "i");

export const isBlockedBot = (userAgent: string | null): boolean =>
  userAgent !== null && PATTERN.test(userAgent);

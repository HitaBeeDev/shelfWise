import { llmsTxt } from "@/lib/llms";

/** /llms.txt (CHECKLIST §3.2): built from the shop's constants at build time. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

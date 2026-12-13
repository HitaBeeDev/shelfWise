import { llmsTxt } from "@/lib/llms/llms-txt";

export function GET() {
  return new Response(llmsTxt(), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

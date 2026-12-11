import { headers } from "next/headers";

/** The visitor's IP as Vercel reports it (it overwrites both headers, so not spoofable). */
export async function visitorIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

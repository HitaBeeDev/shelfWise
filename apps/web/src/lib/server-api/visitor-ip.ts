import { headers } from "next/headers";

/** The visitor's IP as Netlify reports it (it overwrites the header, so not spoofable). */
export async function visitorIp(): Promise<string | null> {
  const h = await headers();
  return (
    h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null
  );
}

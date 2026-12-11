/**
 * Rate limits: every server-side read comes from a few Vercel IPs,
 * so it sends INTERNAL_API_SECRET (server-only, same value as the API's). Cached reads
 * then skip the limits; the uncached search also names the visitor (`clientIp`), who is
 * limited as if calling the API directly.
 */
export function apiHeaders(clientIp?: string | null): HeadersInit {
  const secret = process.env.INTERNAL_API_SECRET;
  return {
    Accept: "application/json",
    ...(secret ? { "x-internal-secret": secret } : {}),
    ...(secret && clientIp ? { "x-client-ip": clientIp } : {}),
  };
}

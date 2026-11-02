import { routes } from "@/lib/routes";

/**
 * Where to go after signing in. Only same-site paths are allowed: `?next=https://evil.example`
 * or `//evil.example` would turn the sign-in page into an open redirect for phishing.
 * Auth pages themselves are skipped (no bouncing back to the form).
 */
export function safeNext(
  next: string | null | undefined,
  fallback: string = routes.account(),
): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  if (next.startsWith("/auth/")) return fallback;
  return next;
}

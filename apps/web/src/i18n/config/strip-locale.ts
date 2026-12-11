/** The path without its language prefix: "/de/books" → "/books", "/de" → "/". */
export function stripLocale(pathname: string): string {
  if (pathname === "/de" || pathname === "/en") return "/";
  if (pathname.startsWith("/de/") || pathname.startsWith("/en/")) return pathname.slice(3);
  return pathname;
}

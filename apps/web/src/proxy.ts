import { type NextRequest, NextResponse } from "next/server";

/**
 * The shop's language routing (src/i18n/config.ts). English keeps today's URLs and is
 * served from the `[lang]` route by an internal rewrite (/books → /en/books, invisible to
 * the reader); German URLs carry their prefix (/de/books) and pass straight through.
 * An explicit /en/… URL redirects to its unprefixed form, so each page has one address.
 * The admin panel, API routes, invoices, the design page and static files are untouched
 * (see `config.matcher`).
 */
export function proxy(request: NextRequest) {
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
  matcher: ["/((?!_next|api|admin|invoice|design|monitoring|.*\\..*).*)"],
};

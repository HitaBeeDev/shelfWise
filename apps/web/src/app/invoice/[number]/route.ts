import { buildPath, contract, orderNumberSchema } from "@shelfwise/shared";

import { API_BASE_URL } from "@/lib/env";

/**
 * ★ `GET /invoice/{number}?token=…`: the invoice link in the order confirmation email
 * (CHECKLIST 25.8). Guests have no account to sign in to, so the email carries a token
 * the API signed for this order; this route passes it on and streams the PDF back, so
 * the link stays on the shop's own domain. Anything the API refuses (no token, a wrong
 * one, an unpaid order) becomes a plain-text page, never the API's JSON.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ number: string }> },
): Promise<Response> {
  const { number } = await params;
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!orderNumberSchema.safeParse(number).success || !token) {
    return text("This invoice link isn't valid.", 404);
  }
  const url = new URL(`${API_BASE_URL}${buildPath(contract["orders.invoice"].path, { number })}`);
  url.searchParams.set("token", token);
  const res = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!res) return text("The invoice couldn't be loaded. Please try again later.", 502);
  if (res.status === 409) {
    return text("The invoice is ready once the payment has gone through.", 409);
  }
  if (!res.ok) return text("This invoice link isn't valid.", 404);
  return new Response(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        res.headers.get("content-disposition") ?? `attachment; filename="Rechnung.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

const text = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

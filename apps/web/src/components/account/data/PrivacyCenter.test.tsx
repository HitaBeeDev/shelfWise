import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { PrivacyCenter } from "./PrivacyCenter";

vi.mock("@/components/providers/auth/use-user", () => ({
  useUser: () => ({ user: { id: "u1", name: "Rosa" }, status: "authenticated" }),
}));
vi.mock("@/components/ui/toast/use-toast", () => ({ useToast: () => () => undefined }));
// The saved states, as the API would give them.
vi.mock("@/components/shop/personal/use-personalization", () => ({
  usePersonalization: () => ({
    enabled: false,
    since: null,
    set: () => undefined,
    setAsync: () => Promise.resolve(),
    pending: false,
  }),
}));
vi.mock("@/components/shop/personal/use-view-history", () => ({
  useViewHistory: () => ({
    remembering: true,
    browserViewed: [],
    setRemembering: () => undefined,
    setRememberingAsync: () => Promise.resolve(),
    record: () => undefined,
    clear: () => undefined,
    pending: false,
  }),
}));
vi.mock("@/components/shop/personal/use-dismissals", () => ({
  useDismissals: () => ({ count: 2, clear: { isPending: false, mutate: () => undefined } }),
}));

const html = renderToStaticMarkup(
  <QueryClientProvider client={new QueryClient()}>
    <PrivacyCenter />
  </QueryClientProvider>,
);

describe("Your data", () => {
  it("shows each optional setting with its saved state", () => {
    expect(html).toContain("Privacy preferences");
    expect(html).toMatch(/role="switch" aria-checked="false"[^>]*aria-labelledby/);
    expect(html).toMatch(/role="switch" aria-checked="true"/);
    expect(html).toContain("Remember the last 12 books you opened.");
    expect(html).toContain("Turning this off clears your saved history.");
    expect(html).toContain("2 books are marked “Not interested”.");
  });

  it("keeps what's kept and why, behind “How this works”", () => {
    expect(html.match(/>How this works</g)).toHaveLength(4);
    expect(html.match(/What we keep:/g)).toHaveLength(4);
    expect(html).toContain("Whether you said yes, and since when.");
  });

  it("offers “Delete my history” and says what it keeps", () => {
    expect(html).toContain("Delete my history");
    expect(html).toContain("Your switches, interests, orders and lists stay.");
  });

  it("lists what an account needs, with where to manage it", () => {
    expect(html).toContain("Needed for your account and orders");
    expect(html).toContain("never the full number or security code");
    expect(html).toContain('href="/account/orders"');
    expect(html).toContain('href="/impressum#datenschutz"');
  });
});

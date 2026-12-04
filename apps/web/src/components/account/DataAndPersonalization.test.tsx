import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { DataAndPersonalization } from "./DataAndPersonalization";

vi.mock("@/components/providers/AuthProvider", () => ({
  useUser: () => ({ user: { id: "u1", name: "Rosa" }, status: "authenticated" }),
}));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => () => undefined }));
// The controls have their own tests; here they only need to be in the right place.
vi.mock("./PersonalizationSettings", () => ({ PersonalizationSettings: () => <i>consent</i> }));
vi.mock("./InterestsForm", () => ({ InterestsForm: () => <i>interests</i> }));
vi.mock("./HiddenSuggestions", () => ({ HiddenSuggestions: () => <i>hidden</i> }));
vi.mock("@/components/shop/personal/RememberViewingSwitch", () => ({
  RememberViewingSwitch: () => <i>remember</i>,
  ClearViewedButton: () => <i>clear</i>,
}));

const html = renderToStaticMarkup(
  <QueryClientProvider client={new QueryClient()}>
    <DataAndPersonalization />
  </QueryClientProvider>,
);

describe("Your data", () => {
  it("says what's kept and why for each optional kind, next to its control", () => {
    for (const control of ["consent", "remember", "clear", "interests", "hidden"]) {
      expect(html).toContain(`<i>${control}</i>`);
    }
    expect(html.match(/>What we keep</g)).toHaveLength(4);
    expect(html.match(/>Why</g)).toHaveLength(4);
    expect(html).toContain("The last 12 books you opened");
  });

  it("offers “Delete my history” and says what it keeps", () => {
    expect(html).toContain("Delete my history");
    expect(html).toContain("Your switches, interests, orders and lists stay.");
  });

  it("lists what an account needs, with where to manage it", () => {
    expect(html).toContain("Needed for your account and orders");
    expect(html).toContain("Card numbers stay with the payment provider");
    expect(html).toContain('href="/account/orders"');
    expect(html).toContain('href="/impressum#datenschutz"');
  });
});

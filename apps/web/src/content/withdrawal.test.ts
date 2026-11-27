import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import WithdrawalPage from "@/app/[lang]/(shop)/widerruf/page";

import {
  returnCostSentence,
  WITHDRAWAL_DAYS,
  withdrawalNote,
  withdrawalSummary,
} from "./withdrawal";

const plain = (html: string) => html.replaceAll("<!-- -->", "");

describe("withdrawal terms (CHECKLIST 25.1)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("says the same thing under the buy button and in the legal text", () => {
    expect(WITHDRAWAL_DAYS).toBe(14);
    expect(withdrawalNote()).toBe("14 days to change your mind. Return postage is on you.");
    expect(returnCostSentence()).toBe(
      "Sie tragen die unmittelbaren Kosten der Rücksendung der Waren.",
    );
    // Checkout's review step (CHECKLIST 25.7) agrees too.
    expect(withdrawalSummary().join(" ")).toMatch(/within 14 days.*you pay the direct cost/);
  });

  it("fills the statutory text with the operator from the Impressum settings", () => {
    vi.stubEnv("IMPRESSUM_NAME", "Erika Muster");
    vi.stubEnv("IMPRESSUM_STREET", "Musterweg 1");
    vi.stubEnv("IMPRESSUM_POSTAL_CITY", "10115 Berlin");
    vi.stubEnv("IMPRESSUM_EMAIL", "widerruf@example.test");
    const html = plain(renderToStaticMarkup(createElement(WithdrawalPage)));
    expect(html).toContain("Erika Muster, Musterweg 1, 10115 Berlin, Deutschland");
    expect(html).toContain('href="mailto:widerruf@example.test"');
    expect(html).toContain("binnen vierzehn Tagen ohne Angabe von Gründen");
    expect(html).toContain("Sie tragen die unmittelbaren Kosten der Rücksendung der Waren.");
    expect(html).toContain("Muster-Widerrufsformular");
    expect(html).toContain('id="formular"');
    expect(html).toContain('lang="de"');
  });

  it("marks the missing operator details instead of leaving a gap", () => {
    for (const key of ["NAME", "STREET", "POSTAL_CITY", "EMAIL"])
      vi.stubEnv(`IMPRESSUM_${key}`, "");
    const html = plain(renderToStaticMarkup(createElement(WithdrawalPage)));
    expect(html).toContain("noch nicht eingerichtet");
  });
});

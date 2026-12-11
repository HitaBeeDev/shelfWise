import { type Appearance } from "@stripe/stripe-js";

export function appearance(): Appearance {
  // Rendered on the server too (a client component): Stripe's defaults there.
  if (typeof document === "undefined") return { theme: "stripe" };
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    theme: "stripe",
    variables: {
      colorPrimary: token("--accent", "#8a2e1f"),
      colorText: token("--ink", "#221c16"),
      colorBackground: token("--surface", "#ffffff"),
      colorDanger: token("--danger", "#b42318"),
      borderRadius: "4px",
    },
  };
}

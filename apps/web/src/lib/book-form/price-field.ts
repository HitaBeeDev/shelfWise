import { z } from "zod";

import { parseEuros } from "./parse-euros";
import { required } from "./required";

export const priceField = required().transform((v, ctx) => {
  const cents = parseEuros(v);
  if (cents === null) {
    ctx.addIssue({ code: "custom", message: "Enter a price like 12,90." });
    return z.NEVER;
  }
  if (cents < 1) {
    ctx.addIssue({ code: "custom", message: "The price must be above 0 €." });
    return z.NEVER;
  }
  return cents;
});

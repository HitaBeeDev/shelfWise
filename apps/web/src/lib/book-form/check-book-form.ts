import type { z } from "zod";

import type { BookFormFieldValues } from "./book-form.types";
import { parseCentimetres } from "./parse-centimetres";

export function checkBookForm(v: BookFormFieldValues, ctx: z.RefinementCtx) {
  const sizes = [v.heightCm, v.widthCm, v.depthCm].map(parseCentimetres);
  sizes.forEach((size, i) => {
    if (size === "invalid") {
      ctx.addIssue({
        code: "custom",
        path: [["heightCm", "widthCm", "depthCm"][i]!],
        message: "Enter centimetres like 13,5.",
      });
    }
  });
  if (
    !sizes.includes("invalid") &&
    sizes.some((s) => s === null) &&
    sizes.some((s) => s !== null)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["heightCm"],
      message: "Give height, width and depth, or none of them.",
    });
  }
  if (v.work.mode === "existing" && !v.work.id) {
    ctx.addIssue({
      code: "custom",
      path: ["work"],
      message: "Pick the book this is an edition of.",
    });
  }
  if (v.work.mode === "new" && !v.work.title && !v.title) {
    ctx.addIssue({ code: "custom", path: ["work"], message: "Give the work a title." });
  }
}

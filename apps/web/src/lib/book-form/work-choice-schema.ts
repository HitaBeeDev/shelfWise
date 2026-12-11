import { idSchema } from "@shelfwise/shared";
import { z } from "zod";

export const workChoiceSchema = z.discriminatedUnion("mode", [
  /** The work this edition already belongs to (edit only). */
  z.object({ mode: z.literal("keep"), id: idSchema }),
  /** Another edition of a book that's already in the shop. */
  z.object({
    mode: z.literal("existing"),
    id: idSchema.optional(),
    label: z.string(),
  }),
  z.object({ mode: z.literal("new"), title: z.string().trim() }),
]);

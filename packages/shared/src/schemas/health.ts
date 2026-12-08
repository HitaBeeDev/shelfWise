import { z } from "zod";

export const healthSchema = z.object({
  status: z.enum(["ok", "error"]),
  /** Readiness only. */
  checks: z.record(z.string(), z.enum(["up", "down"])).optional(),
});
export type Health = z.infer<typeof healthSchema>;

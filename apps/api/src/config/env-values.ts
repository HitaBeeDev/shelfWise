import { z } from "zod";

/** `KEY=` in a .env file arrives as ""; treat it as unset so defaults apply. */
const unset = (value: unknown) => (value === "" ? undefined : value);
export const optional = <T extends z.ZodType>(schema: T) => z.preprocess(unset, schema.optional());
export const required = <T extends z.ZodType>(schema: T) => z.preprocess(unset, schema);

export const port = z.coerce.number().int().min(1).max(65_535);

export const urlWithProtocol = (protocols: string[], example: string) =>
  z.string({ error: "is required" }).refine(
    (value) => {
      try {
        return protocols.includes(new URL(value).protocol);
      } catch {
        return false;
      }
    },
    { error: `must be a ${protocols.map((p) => `${p}//`).join(" or ")} URL, e.g. ${example}` },
  );

export const postgresUrl = urlWithProtocol(
  ["postgres:", "postgresql:"],
  "postgresql://user:password@localhost:5432/shelfwise",
);

/** Scheme, host and port only, no trailing slash. */
const origin = z.string().refine(
  (value) => {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && url.origin === value;
    } catch {
      return false;
    }
  },
  { error: "must be origins like https://shelfwise.example (no path, no trailing slash)" },
);

/** Comma-separated. */
export const originList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  )
  .pipe(z.array(origin).min(1));

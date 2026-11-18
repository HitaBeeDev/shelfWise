import {
  type AdminBook,
  authorRoleSchema,
  bookFormatSchema,
  bookInputSchema,
  editionFeatureSchema,
  idSchema,
  isbn13Schema,
  type IsbnLookupResponse as Lookup,
  languageSchema,
} from "@shelfwise/shared";
import { z } from "zod";

/**
 * The admin book form. Fields hold what the admin types (strings: "978-3-…", "12,90",
 * "winter, cozy"); the schema turns them into the API's `BookInput`, then checks the
 * result against `bookInputSchema` itself, so the browser can never accept a book the
 * API would reject. No sale-price field, by law (Buchpreisbindung).
 */

const required = (message = "This field is required.") => z.string().trim().min(1, message);

/** "1 234" / "1234" → 1234; empty or not a whole number is an error. */
const wholeNumber = (min: number, max: number) =>
  required()
    .transform((v) => v.replace(/[\s.]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d+$/, "Enter a whole number.")
        .transform(Number)
        .pipe(z.number().int().min(min).max(max)),
    );

/** Empty → null; otherwise a whole number in range (weights, ages). */
const optionalWholeNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.]/g, ""))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .regex(/^\d+$/, "Enter a whole number.")
          .transform(Number)
          .pipe(z.number().int().min(min).max(max)),
      ]),
    );

/** Centimetres as typed ("21", "13,5", "2.4"); empty → null. */
export function parseCentimetres(input: string): number | null | "invalid" {
  const cleaned = input.trim().replace(",", ".");
  if (!cleaned) return null;
  if (!/^\d+(\.\d)?$/.test(cleaned)) return "invalid";
  return Math.round(Number(cleaned) * 10);
}

/** Hyphens and spaces are fine ("978-3-16-148410-0"); the checksum still has to match. */
export const isbnField = required()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(isbn13Schema);

/** Euros as typed in Germany or the UK: "12,90", "12.90", "12", "€ 12,90" → cents. */
export function parseEuros(input: string): number | null {
  const cleaned = input.replace(/[€\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

const priceField = required().transform((v, ctx) => {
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

/** "winter, cozy ,  crime" → ["winter", "cozy", "crime"], case-insensitively de-duplicated. */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  return input
    .split(",")
    .map((t) => t.trim())
    .filter((t) => {
      const key = t.toLowerCase();
      if (!t || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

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
export type WorkChoice = z.infer<typeof workChoiceSchema>;

export const bookFormSchema = z
  .object({
    isbn: isbnField,
    work: workChoiceSchema,
    title: required().pipe(bookInputSchema.shape.title),
    subtitle: z.string().trim().max(300),
    description: required().pipe(bookInputSchema.shape.description),
    authors: z
      .array(
        z.object({
          authorId: idSchema,
          /** Display only; the API takes ids. */
          name: z.string(),
          role: authorRoleSchema,
        }),
      )
      .min(1, "Add at least one author."),
    format: bookFormatSchema,
    pages: wholeNumber(1, 5000),
    language: languageSchema,
    publishedYear: wholeNumber(1450, 2100),
    publisher: required().pipe(bookInputSchema.shape.publisher),
    genreId: required("Choose a genre."),
    tags: z
      .string()
      .transform(parseTags)
      .pipe(z.array(z.string().max(50, "Keep each subject under 50 characters.")).max(30)),
    price: priceField,
    stock: wholeNumber(0, 100_000),
    lowStockThreshold: wholeNumber(0, 100_000),
    isActive: z.boolean(),
    outOfPrint: z.boolean(),
    /** Open Library cover id: kept as is (a custom cover wins over it in the shop). */
    coverId: z.number().int().nullable(),
    customCover: bookInputSchema.shape.customCover,
    // Edition details (CHECKLIST 25.1), all optional.
    editionFeatures: z.array(editionFeatureSchema),
    heightCm: z.string(),
    widthCm: z.string(),
    depthCm: z.string(),
    weightGrams: optionalWholeNumber(10, 10_000),
    readingAgeMin: optionalWholeNumber(0, 18),
    /** Review quotes (CHECKLIST 25.1); the link may stay empty. */
    editorialReviews: z
      .array(
        z.object({
          quote: z
            .string()
            .trim()
            .min(1, "Enter the quote, or remove this review.")
            .max(400, "Keep the quote under 400 characters."),
          source: z
            .string()
            .trim()
            .min(1, "Name where it's from, e.g. Die Zeit.")
            .max(120, "Keep the source under 120 characters."),
          url: z.union([
            z.literal(""),
            z
              .url({ protocol: /^https?$/, error: "Enter a full link starting with https://." })
              .max(500),
          ]),
        }),
      )
      .max(6, "Six quotes at most."),
  })
  .superRefine((v, ctx) => {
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
  })
  .transform((v): z.input<typeof bookInputSchema> => ({
    isbn: v.isbn,
    work:
      v.work.mode === "new"
        ? { title: v.work.title || v.title }
        : { id: v.work.mode === "keep" ? v.work.id : v.work.id! },
    title: v.title,
    subtitle: v.subtitle || null,
    description: v.description,
    authors: v.authors.map(({ authorId, role }) => ({ authorId, role })),
    format: v.format,
    pages: v.pages,
    language: v.language,
    publishedYear: v.publishedYear,
    publisher: v.publisher,
    genreId: v.genreId,
    tags: v.tags,
    priceCents: v.price,
    stock: v.stock,
    lowStockThreshold: v.lowStockThreshold,
    isActive: v.isActive,
    outOfPrint: v.outOfPrint,
    coverId: v.coverId,
    customCover: v.customCover,
    editionFeatures: v.editionFeatures,
    dimensions: sizesToDimensions(v.heightCm, v.widthCm, v.depthCm),
    weightGrams: v.weightGrams,
    readingAgeMin: v.readingAgeMin,
    editorialReviews: v.editorialReviews.map((r) => ({ ...r, url: r.url || null })),
  }))
  .pipe(bookInputSchema);

/** The three size fields → millimetres, or null when they're empty (checked above). */
function sizesToDimensions(height: string, width: string, depth: string) {
  const [h, w, d] = [height, width, depth].map(parseCentimetres);
  return typeof h === "number" && typeof w === "number" && typeof d === "number"
    ? { heightMm: h, widthMm: w, depthMm: d }
    : null;
}

/** Millimetres → the centimetres field ("135" → "13,5"). */
const cmInput = (mm: number) => (mm / 10).toLocaleString("de-DE", { maximumFractionDigits: 1 });

export type BookFormValues = z.input<typeof bookFormSchema>;

const euroInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** Empty form for a new book. */
export const EMPTY_BOOK_FORM: BookFormValues = {
  isbn: "",
  work: { mode: "new", title: "" },
  title: "",
  subtitle: "",
  description: "",
  authors: [],
  format: "PAPERBACK",
  pages: "",
  language: "de",
  publishedYear: "",
  publisher: "",
  genreId: "",
  tags: "",
  price: "",
  stock: "0",
  lowStockThreshold: "3",
  isActive: true,
  outOfPrint: false,
  coverId: null,
  customCover: null,
  editionFeatures: [],
  heightCm: "",
  widthCm: "",
  depthCm: "",
  weightGrams: "",
  readingAgeMin: "",
  editorialReviews: [],
};

/** An existing book as form values. */
export function toBookFormValues(book: AdminBook): BookFormValues {
  return {
    isbn: book.isbn,
    work: { mode: "keep", id: book.workId },
    title: book.title,
    subtitle: book.subtitle ?? "",
    description: book.description,
    authors: [...book.authors]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ authorId: c.author.id, name: c.author.name, role: c.role })),
    format: book.format,
    pages: String(book.pages),
    language: book.language,
    publishedYear: String(book.publishedYear),
    publisher: book.publisher,
    genreId: book.genre.id,
    tags: book.tags.join(", "),
    price: euroInput(book.priceCents),
    stock: String(book.stock),
    lowStockThreshold: String(book.lowStockThreshold),
    isActive: book.isActive,
    outOfPrint: book.outOfPrint,
    coverId: book.coverId,
    customCover: book.customCover,
    editionFeatures: book.editionFeatures,
    heightCm: book.dimensions ? cmInput(book.dimensions.heightMm) : "",
    widthCm: book.dimensions ? cmInput(book.dimensions.widthMm) : "",
    depthCm: book.dimensions ? cmInput(book.dimensions.depthMm) : "",
    weightGrams: book.weightGrams === null ? "" : String(book.weightGrams),
    readingAgeMin: book.readingAgeMin === null ? "" : String(book.readingAgeMin),
    editorialReviews: book.editorialReviews.map((r) => ({ ...r, url: r.url ?? "" })),
  };
}

/* ── Fill from ISBN ───────────────────────────────────────────────────────── */

type FillableField = "title" | "subtitle" | "description" | "pages" | "publishedYear" | "publisher";

export const FILL_LABEL: Record<FillableField | "coverId", string> = {
  title: "title",
  subtitle: "subtitle",
  description: "description",
  pages: "pages",
  publishedYear: "year",
  publisher: "publisher",
  coverId: "cover",
};

/**
 * What an Open Library lookup adds to the form: only fields that are still empty, so
 * nothing the admin typed is overwritten. `kept` lists fields Open Library also had.
 */
export function fillFromLookup(
  values: Pick<BookFormValues, FillableField | "coverId" | "customCover">,
  lookup: Lookup,
): {
  patch: Partial<Pick<BookFormValues, FillableField | "coverId">>;
  filled: (FillableField | "coverId")[];
  kept: (FillableField | "coverId")[];
} {
  const found: Partial<Record<FillableField, string>> = {
    title: lookup.title,
    subtitle: lookup.subtitle ?? undefined,
    description: lookup.description,
    pages: lookup.pages === undefined ? undefined : String(lookup.pages),
    publishedYear: lookup.publishedYear === undefined ? undefined : String(lookup.publishedYear),
    publisher: lookup.publisher,
  };
  const patch: Partial<Pick<BookFormValues, FillableField | "coverId">> = {};
  const filled: (FillableField | "coverId")[] = [];
  const kept: (FillableField | "coverId")[] = [];

  for (const [field, value] of Object.entries(found) as [FillableField, string | undefined][]) {
    if (!value?.trim()) continue;
    if (String(values[field] ?? "").trim()) kept.push(field);
    else {
      patch[field] = value.trim();
      filled.push(field);
    }
  }
  if (lookup.coverId) {
    if (values.coverId === null) {
      patch.coverId = lookup.coverId;
      filled.push("coverId");
    } else if (values.coverId !== lookup.coverId) kept.push("coverId");
  }
  return { patch, filled, kept };
}

/** "title, pages and year" */
export function listFields(fields: (FillableField | "coverId")[]): string {
  const words = fields.map((f) => FILL_LABEL[f]);
  return words.length > 1
    ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`
    : (words[0] ?? "");
}

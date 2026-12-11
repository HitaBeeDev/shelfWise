import { FillableField } from "./book-form.types";

export const FILL_LABEL: Record<FillableField | "coverId", string> = {
  title: "title",
  subtitle: "subtitle",
  description: "description",
  pages: "pages",
  publishedYear: "year",
  publisher: "publisher",
  coverId: "cover",
};

/** "title, pages and year" */
export function listFields(fields: (FillableField | "coverId")[]): string {
  const words = fields.map((f) => FILL_LABEL[f]);
  return words.length > 1
    ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`
    : (words[0] ?? "");
}

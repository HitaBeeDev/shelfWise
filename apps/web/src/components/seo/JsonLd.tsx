/**
 * A schema.org JSON-LD block. `<` is escaped so text from outside sources (a book's
 * description from Open Library) can never close the script tag.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

import { type TFunction } from "@/i18n/messages/messages.types";

/** No popular shelf: the reader wants that one book. */
export function NoSuchIsbn({ t, isbn }: { t: TFunction; isbn: string }) {
  return (
    <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
      <h2 className="font-serif text-2xl">{t("search.isbn.title", { isbn })}</h2>
      <p className="text-ink-muted">{t("search.isbn.body")}</p>
    </div>
  );
}

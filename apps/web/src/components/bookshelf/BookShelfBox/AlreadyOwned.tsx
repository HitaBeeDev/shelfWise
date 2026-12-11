"use client";

import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useLang } from "@/i18n/client/use-lang";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { hasMessage } from "@/i18n/messages/has-message";
import { routes } from "@/lib/routes";

import { useShelfBook } from "../use-bookshelf/use-shelf-book";

/**
 * A hint, not a block: a second copy can be a gift.
 */
export function AlreadyOwned({ productId }: { productId: string }) {
  const { data } = useShelfBook(productId);
  const t = useT();
  const rich = useRich();
  const lang = useLang();
  const format = useFormat();
  if (!data) return null;
  const [last] = data.purchases;
  const formatName = (f: string) => {
    const key = `format.${f}.label`;
    if (!hasMessage(key)) return t("owned.book");
    return lang === "en" ? t(key).toLowerCase() : t(key);
  };
  if (!last && !data.entry?.owned) return null;
  return (
    <span role="note" className="text-pretty text-ink">
      <span className="font-medium">{t("owned.title")}</span>{" "}
      {last
        ? rich(
            "owned.bought",
            {
              link: (
                <Link
                  href={routes.accountOrder(last.orderNumber)}
                  className="underline underline-offset-2 hover:text-accent"
                />
              ),
            },
            {
              format: formatName(last.format),
              date: format.date(last.orderedAt),
              number: last.orderNumber,
            },
          )
        : t("owned.shelf")}
    </span>
  );
}

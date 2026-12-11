import type { BookDetail } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import type { TFunction } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

const linkClass =
  "font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current";

interface BookBylineProps {
  contributors: BookDetail["authors"];
  t: TFunction;
}

export function BookByline({ contributors, t }: BookBylineProps) {
  const authors = contributors.filter((a) => a.role === "AUTHOR");
  const others = contributors.filter((a) => a.role !== "AUTHOR");
  return (
    <p className="text-lg text-ink-muted">
      {t("bookPage.by")}{" "}
      {authors.map((a, i) => (
        <span key={a.author.id}>
          {i > 0 && (i === authors.length - 1 ? ` ${t("common.and")} ` : ", ")}
          <Link href={routes.author(a.author.slug)} className={linkClass}>
            {a.author.name}
          </Link>
        </span>
      ))}
      {others.map((a) => (
        <span key={a.author.id} className="block text-sm">
          {t(a.role === "TRANSLATOR" ? "bookPage.translatedBy" : "bookPage.editedBy")}{" "}
          <Link href={routes.author(a.author.slug)} className={linkClass}>
            {a.author.name}
          </Link>
        </span>
      ))}
    </p>
  );
}

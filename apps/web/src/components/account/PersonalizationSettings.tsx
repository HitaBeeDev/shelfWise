"use client";

import { PersonalizationSwitch } from "@/components/shop/personal/PersonalizationSwitch";
import { usePersonalization } from "@/components/shop/personal/use-personalization";
import { Link, useLang, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import { routes } from "@/lib/routes";

/**
 * ★ Settings → Personalised suggestions (CHECKLIST 25.2): the consent switch, what it
 * covers, and since when it's on. Off = the homepage's generic sections only.
 */
export function PersonalizationSettings() {
  const personalization = usePersonalization();
  const t = useT();
  const lang = useLang();
  if (!personalization) return <p className="text-sm text-ink-muted">{t("common.loading")}</p>;
  const date = new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    dateStyle: "long",
    timeZone: "Europe/Berlin",
  });
  return (
    <div className="grid content-start gap-3 text-sm">
      <PersonalizationSwitch />
      <p className="text-ink-muted">{t("personalSettings.body")}</p>
      <p className="text-ink-muted" aria-live="polite">
        {personalization.enabled && personalization.since
          ? t("personalSettings.onSince", { date: date.format(new Date(personalization.since)) })
          : t("personalSettings.off")}{" "}
        <Link
          href={`${routes.privacy()}#data`}
          className="text-accent underline underline-offset-4"
        >
          {t("personalSettings.data")}
        </Link>
      </p>
    </div>
  );
}

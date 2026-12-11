"use client";

import { useState } from "react";

import { isActiveLink } from "@/components/account/AccountNav/is-active-link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";

import { SETTINGS_LINKS } from "./edition-nav-links";
import { ReaderLinks } from "./ReaderLinks";
import { SettingsMenu } from "./SettingsMenu";

export function EditionNav() {
  const t = useT();
  const pathname = useShopPathname();
  const [preview, setPreview] = useState<string | null>(null);
  // On an administrative page, "Account settings" is the current section.
  const inSettings = SETTINGS_LINKS.some((l) => isActiveLink(l.href, pathname));

  return (
    <nav aria-label={t("accountNav.label")} className="flex items-stretch border-y border-ink">
      <ReaderLinks preview={preview} onPreview={setPreview} />
      <SettingsMenu inSettings={inSettings} previewing={preview !== null} />
    </nav>
  );
}

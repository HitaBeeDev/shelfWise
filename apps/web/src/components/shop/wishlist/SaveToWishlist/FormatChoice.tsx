"use client";

import { buyBoxAction, buyBoxActionLabel } from "@/components/shop/book/buy-box-actions";
import { navItemClass } from "@/components/shop/nav/nav-styles";
import { NavDisclosure } from "@/components/shop/nav/NavDisclosure/NavDisclosure";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Heart } from "./Heart";

/** "This edition" or "any format", for a title that has another format in this language. */
export function FormatChoice({ onSave }: { onSave: (anyFormat: boolean) => void }) {
  const t = useT();
  return (
    <NavDisclosure
      align="end"
      ariaLabel={t("save.save")}
      buttonClassName={cn(buyBoxAction, "gap-1.5 aria-expanded:bg-surface-sunken")}
      panelClassName="w-64"
      label={
        <>
          <Heart filled={false} />
          <span className={buyBoxActionLabel}>{t("save.short")}</span>
        </>
      }
    >
      <ul className="grid gap-0.5">
        <li>
          <button
            type="button"
            onClick={() => onSave(false)}
            className={cn(navItemClass, "w-full text-left")}
          >
            {t("save.edition")}
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => onSave(true)}
            className={cn(navItemClass, "grid w-full justify-items-start text-left")}
          >
            {t("save.any")}
            <span className="text-xs text-ink-muted">{t("save.anyHint")}</span>
          </button>
        </li>
      </ul>
    </NavDisclosure>
  );
}

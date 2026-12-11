"use client";

import type { WishlistItem } from "@shelfwise/shared";
import { useId } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";
import { otherFormats } from "@/lib/wishlist/other-formats";

import { DialogSection } from "../WishlistDialog/DialogSection";
import { SELECT } from "./book-options.constants";
import { Chevron } from "./Chevron";

interface EditionChoiceProps {
  item: WishlistItem;
  disabled: boolean;
  onChange: (anyFormat: boolean) => void;
}

export function EditionChoice({ item, disabled, onChange }: EditionChoiceProps) {
  const t = useT();
  const id = useId();
  const others = otherFormats(item);
  return (
    <DialogSection label={<label htmlFor={id}>{t("wishPage.edition")}</label>}>
      <div className="relative">
        <select
          id={id}
          value={item.anyFormat ? "any" : "this"}
          disabled={disabled}
          onChange={(e) => onChange(e.currentTarget.value === "any")}
          className={SELECT}
        >
          <option value="this">{t("wishItem.this")}</option>
          <option value="any">{t("wishItem.any")}</option>
        </select>
        <Chevron />
      </div>
      {item.anyFormat && others.length > 0 && (
        <p className="text-sm text-ink-muted">
          {t("wishItem.showing", {
            others: others
              .map(
                (f) =>
                  `${t(`format.${f.format}.label`)} ${formatCents(f.priceCents)}${f.stock > 0 ? "" : t("wishItem.soldOut")}`,
              )
              .join(", "),
          })}
        </p>
      )}
    </DialogSection>
  );
}

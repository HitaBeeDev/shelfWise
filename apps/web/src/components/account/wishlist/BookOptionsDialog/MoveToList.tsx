"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";

import { DialogSection } from "../WishlistDialog/DialogSection";
import { SELECT } from "./book-options.constants";
import { Chevron } from "./Chevron";

interface MoveToListProps {
  title: string;
  others: WishlistList[];
  disabled: boolean;
  onMove: (listId: string) => void;
}

export function MoveToList({ title, others, disabled, onMove }: MoveToListProps) {
  const t = useT();
  const id = useId();
  if (others.length === 0) return null;
  return (
    <DialogSection label={<label htmlFor={id}>{t("wishPage.list")}</label>}>
      <div className="relative">
        <select
          id={id}
          value=""
          disabled={disabled}
          aria-label={t("wishItem.moveLabel", { title })}
          onChange={(e) => {
            const to = e.currentTarget.value;
            if (to) onMove(to);
          }}
          className={SELECT}
        >
          <option value="">{t("wishItem.moveTo")}</option>
          {others.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <Chevron />
      </div>
    </DialogSection>
  );
}

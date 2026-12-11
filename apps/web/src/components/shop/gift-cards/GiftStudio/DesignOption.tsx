"use client";

import type { GiftCardDesign } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { STUDIO } from "../designs";

interface DesignOptionProps {
  name: GiftCardDesign;
  groupName: string;
  checked: boolean;
  onPick: (design: GiftCardDesign) => void;
}

export function DesignOption({ name, groupName, checked, onPick }: DesignOptionProps) {
  const t = useT();
  const s = STUDIO[name];
  return (
    <label className="group/design grid cursor-pointer gap-1.5">
      <input
        type="radio"
        name={groupName}
        value={name}
        checked={checked}
        onChange={() => onPick(name)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        style={{ backgroundColor: s.card, color: s.text }}
        className="relative grid aspect-[5/3] content-center px-2.5 leading-[0.9] tracking-[-0.03em] ring-1 ring-(--st-fg)/20 outline-offset-3 transition-[translate,outline-color] duration-[180ms] ease-page group-hover/design:-translate-y-0.5 peer-checked:outline-[1.5px] peer-checked:outline-(--st-fg) peer-focus-visible:outline-2 peer-focus-visible:outline-(--st-fg)"
      >
        <span className="text-[0.6875rem] font-black uppercase">{t(s.heavy)}</span>
        <em className="font-editorial text-[0.875rem] italic">
          {t(s.italic)}
          <span style={{ color: s.accent }}>.</span>
        </em>
      </span>
      <span className="flex items-center gap-1.5 text-xs font-medium">
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className="size-3 opacity-0 transition-opacity duration-150 group-has-checked/design:opacity-100"
        >
          <path d="M2 6.5 5 9.2 10 3" fill="none" stroke="currentColor" strokeWidth="1.75" />
        </svg>
        {t(s.name)}
      </span>
    </label>
  );
}

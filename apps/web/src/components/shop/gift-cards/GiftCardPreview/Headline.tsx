"use client";

import type { GiftCardDesign } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { STUDIO } from "../designs";

export function Headline({ design }: { design: GiftCardDesign }) {
  const t = useT();
  const d = STUDIO[design];
  return (
    <>
      <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
        <span className="block text-[9.5cqi] font-black uppercase">{t(d.heavy)}</span>
      </span>
      <span className="-mb-[0.14em] block overflow-hidden pr-[0.1em] pb-[0.14em]">
        <em className="block font-editorial text-[10.5cqi] font-normal tracking-[0.005em] italic">
          {t(d.italic)}
          <span style={{ color: d.accent }}>.</span>
        </em>
      </span>
    </>
  );
}

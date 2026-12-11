"use client";

import { useT } from "@/i18n/client/use-t";

export function DiscoveryHeadline() {
  const t = useT();
  return (
    <h2
      id="ed-discovery-title"
      style={{ gridArea: "head" }}
      className="self-end text-[clamp(2rem,1.5rem+1.4vw,2.75rem)] leading-[0.86] tracking-[-0.045em]"
    >
      <span className="block font-black uppercase">{t("edition.discovery.line1")}</span>
      <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
        {t("edition.discovery.line2")}
        <span className="text-[#171714]">.</span>
      </em>
    </h2>
  );
}

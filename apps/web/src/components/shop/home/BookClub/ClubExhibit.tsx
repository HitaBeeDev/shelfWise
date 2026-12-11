"use client";

import { useT } from "@/i18n/client/use-t";

import type { Pick } from "../home-data/home-data.types";
import type { useStackedPager } from "../stacked-pager/use-stacked-pager";
import { ClubCounter } from "./ClubCounter";
import { ClubCovers } from "./ClubCovers";
import { ClubMarks } from "./ClubMarks";
import { ClubSteps } from "./ClubSteps";

export function ClubExhibit({
  picks,
  pager,
}: {
  picks: Pick[];
  pager: ReturnType<typeof useStackedPager>;
}) {
  const t = useT();
  const { index, go } = pager;
  return (
    <div className="relative grid justify-items-center gap-5 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
      <span
        aria-hidden
        data-scroll="glow"
        className="pointer-events-none absolute -top-[0.12em] right-[-0.06em] text-[clamp(11rem,5rem+16vw,24rem)] leading-none font-black tracking-[-0.06em] text-transparent select-none [-webkit-text-stroke:2px_rgb(23_23_20/0.16)]"
      >
        03
      </span>
      <ClubCovers picks={picks} stateOf={pager.stateOf} />
      <div
        role="group"
        aria-label={t("home.club.label")}
        onKeyDown={pager.onKeyDown}
        className="flex w-full items-center justify-between gap-3 sm:w-[min(72%,22rem)] lg:w-[min(100%,calc(min(56dvh,33rem)/1.5))]"
      >
        <ClubCounter
          index={index}
          leaving={pager.leaving}
          turned={pager.turned}
          total={picks.length}
        />
        <ClubMarks picks={picks} index={index} onGo={go} />
        <ClubSteps onStep={(d) => go(index + (d === "prev" ? -1 : 1), d)} />
      </div>
    </div>
  );
}

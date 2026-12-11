"use client";

import { useUser } from "@/components/providers/auth/use-user";
import { useT } from "@/i18n/client/use-t";
import { firstName } from "@/lib/first-name";
import { cn } from "@/lib/utils";

import { delayStyle } from "../motion/delayStyle";
import { nameScale } from "./name-scale";

/** Capped by the window's height so short laptops still see the shelf. */
export function MastheadGreeting() {
  const { user } = useUser();
  const t = useT();
  const name = firstName(user?.name) ?? t("edition.reader");

  return (
    <h1 className="min-w-0 text-[min(clamp(3rem,1.3rem+5vw,5.5rem),11dvh)] leading-[0.9] tracking-[-0.045em]">
      <span
        data-ed-mask=""
        className="-mt-[0.12em] inline-block overflow-hidden pt-[0.12em] align-bottom"
      >
        <span style={delayStyle(1)} className="inline-block pr-[0.18em] font-black uppercase">
          {t("edition.hello")}
        </span>
      </span>
      <span
        data-ed-mask=""
        // Room inside the mask for descenders and the italic overhang.
        className="inline-block max-w-full overflow-hidden pr-[0.1em] pb-[0.12em] align-bottom"
      >
        <em
          style={delayStyle(2)}
          className={cn(
            "inline-block max-w-full font-editorial font-normal tracking-[0] [overflow-wrap:anywhere] italic",
            nameScale(name),
          )}
        >
          {name}
          <span className="text-vermilion">.</span>
        </em>
      </span>
    </h1>
  );
}

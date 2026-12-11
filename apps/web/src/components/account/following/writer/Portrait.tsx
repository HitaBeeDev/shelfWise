"use client";

import type { AuthorPhoto } from "@shelfwise/shared";
import Image from "next/image";
import { useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { initials } from "../data/initials";

/**
 * Without a photograph, or if it fails to load, their initials: never a broken image,
 * never a stand-in face.
 */
export function Portrait({
  name,
  photo,
  sizes,
  shape = "portrait",
  className,
}: {
  name: string;
  photo: AuthorPhoto | null;
  sizes: string;
  shape?: "portrait" | "wide";
  className?: string;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        "@container relative w-full overflow-hidden bg-[#e4dfd3] text-[#171714]",
        shape === "wide" ? "aspect-[3/2]" : "aspect-[4/5]",
        className,
      )}
    >
      {photo && !failed ? (
        <Image
          src={photo.url}
          alt={t("authorPage.portrait", { name })}
          fill
          sizes={sizes}
          onError={() => setFailed(true)}
          className="object-cover object-top contrast-[1.04] grayscale transition-[filter] duration-[250ms] ease-page group-focus-within/writer:grayscale-[0.75] group-hover/writer:grayscale-[0.75] motion-reduce:transition-none"
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center font-editorial leading-none tracking-[-0.02em] italic opacity-80",
            shape === "wide" ? "text-[22cqw]" : "text-[38cqw]",
          )}
        >
          {initials(name)}
        </span>
      )}
    </div>
  );
}

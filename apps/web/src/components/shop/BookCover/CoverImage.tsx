"use client";

import Image from "next/image";

import { useT } from "@/i18n/client/use-t";

interface CoverImageProps {
  src: string;
  title: string;
  sizes: string;
  priority: boolean;
  className: string;
  onLoad: () => void;
  onError: () => void;
}

export function CoverImage({
  src,
  title,
  sizes,
  priority,
  className,
  onLoad,
  onError,
}: CoverImageProps) {
  const t = useT();
  return (
    <Image
      src={src}
      alt={t("common.coverOf", { title })}
      fill
      sizes={sizes}
      priority={priority}
      // next/image's priority preloads the cover but leaves its fetch priority at auto.
      fetchPriority={priority ? "high" : undefined}
      onLoad={onLoad}
      onError={onError}
      className={className}
    />
  );
}

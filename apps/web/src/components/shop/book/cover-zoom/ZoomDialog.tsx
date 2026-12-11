"use client";

import Image from "next/image";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

interface ZoomDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  src: string;
}

export function ZoomDialog({ open, onClose, title, src }: ZoomDialogProps) {
  const dialog = useNativeDialog(open, onClose);
  const titleId = useId();
  const t = useT();
  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      className={cn(
        "m-auto max-h-none max-w-none bg-transparent p-0",
        "opacity-0 open:opacity-100 starting:open:opacity-0",
        "transition-[opacity,display,overlay] transition-discrete duration-200 ease-page",
        "backdrop:bg-ink/80 backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
        "motion-reduce:transition-none",
      )}
    >
      <h2 id={titleId} className="sr-only">
        {t("common.coverOf", { title })}
      </h2>
      {open && (
        <div className="relative aspect-[2/3] h-[min(85vh,calc((100vw-2rem)*1.5))] max-h-[85vh]">
          <Image
            src={src}
            alt={t("common.coverOf", { title })}
            fill
            sizes="(min-width: 640px) 57vh, 100vw"
            className="rounded-xs object-contain shadow-lg"
          />
        </div>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={t("common.close")}
        autoFocus
        className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-sm hover:bg-surface focus-visible:outline-2 focus-visible:outline-ring"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </dialog>
  );
}

"use client";

import { useT } from "@/i18n/client/use-t";

import type { Attachment } from "./ContactForm.types";

interface AttachmentListProps {
  attachments: Attachment[];
  onRemove: (index: number) => void;
}

export function AttachmentList({ attachments, onRemove }: AttachmentListProps) {
  const t = useT();
  if (attachments.length === 0) return null;
  return (
    <ul className="grid border-t border-ink/15" aria-live="polite">
      {attachments.map((file, i) => (
        <li
          key={`${file.name}-${i}`}
          className="flex items-center justify-between gap-3 border-b border-ink/15 py-2 text-sm text-ink"
        >
          <span className="min-w-0 truncate">{file.name}</span>
          <button
            type="button"
            onClick={() => onRemove(i)}
            aria-label={t("contact.removeFile", { name: file.name })}
            className="grid size-8 shrink-0 place-items-center text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}

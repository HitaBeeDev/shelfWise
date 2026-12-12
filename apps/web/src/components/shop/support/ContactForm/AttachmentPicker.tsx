"use client";

import { RETURN_PHOTO_MAX_BYTES } from "@shelfwise/shared";
import { type Dispatch, type SetStateAction, useRef } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { photoToDataUrl } from "@/lib/image-data-url/photo-to-data-url";

import { AttachmentList } from "./AttachmentList";
import { MAX_FILES } from "./contact-form.constants";
import type { Attachment } from "./ContactForm.types";

interface AttachmentPickerProps {
  formId: string;
  attachments: Attachment[];
  onChange: Dispatch<SetStateAction<Attachment[]>>;
  onError: (message: string) => void;
}

/** Photos are shrunk in the browser before they're sent. */
export function AttachmentPicker({
  formId,
  attachments,
  onChange,
  onError,
}: AttachmentPickerProps) {
  const t = useT();
  const localize = useLocalizeMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const hintId = `${formId}-files-hint`;
  return (
    <div className="grid gap-2">
      <input
        ref={fileInput}
        id={`${formId}-files`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        aria-label={t("contact.files")}
        aria-describedby={hintId}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])].slice(0, MAX_FILES - attachments.length);
          e.target.value = "";
          Promise.all(
            files.map(async (f) => ({
              name: f.name,
              url: await photoToDataUrl(f, RETURN_PHOTO_MAX_BYTES),
            })),
          )
            .then((added) => onChange((list) => [...list, ...added].slice(0, MAX_FILES)))
            .catch((err: unknown) =>
              onError(err instanceof Error ? localize(err.message) : t("contact.imageFailed")),
            );
        }}
      />
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <button
          type="button"
          disabled={attachments.length >= MAX_FILES}
          onClick={() => fileInput.current?.click()}
          aria-describedby={hintId}
          className="group/attach inline-flex items-center gap-2 text-sm font-medium text-ink transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-45 pointer-coarse:py-1"
        >
          <span
            aria-hidden
            className="grid size-5 place-items-center border border-ink text-[0.8125rem] leading-none transition-[background-color,color] duration-[160ms] group-hover/attach:bg-ink group-hover/attach:text-paper"
          >
            +
          </span>
          <span className="underline decoration-ink/25 underline-offset-4 group-hover/attach:decoration-ink">
            {t("contact.attach")}
          </span>
        </button>
        <span id={hintId} className="text-xs text-ink-muted">
          {t("contact.filesHint")}
          <span className="sr-only"> · {t("contact.filesDetail")}</span>
        </span>
        <span aria-hidden className="basis-full text-[0.6875rem] text-ink-muted/80">
          {t("contact.filesDetail")}
        </span>
      </div>
      <AttachmentList
        attachments={attachments}
        onRemove={(i) => onChange((list) => list.filter((_, j) => j !== i))}
      />
    </div>
  );
}

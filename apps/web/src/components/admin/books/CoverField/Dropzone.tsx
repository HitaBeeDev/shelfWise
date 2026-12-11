"use client";

import { type DragEvent, useId, useRef, useState } from "react";

import { COVER_ACCEPT } from "@/lib/cloudinary-upload/cloudinary-upload.constants";
import { cn } from "@/lib/utils";

import type { Upload } from "./CoverField.types";
import { DropPrompt } from "./DropPrompt";
import { UploadProgress } from "./UploadProgress";

export function Dropzone({
  onFile,
  upload,
  compact,
}: {
  onFile: (file: File) => void;
  upload: Upload;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hintId = useId();
  const busy = upload.state === "uploading";

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (file && !busy) onFile(file);
  };

  return (
    <div className="grid gap-2">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={onDrop}
        className={cn(
          "grid place-items-center gap-2 rounded-md border-2 border-dashed border-line-strong px-4 text-center transition-colors",
          compact ? "py-4" : "py-8",
          over && "border-accent bg-accent-soft",
        )}
      >
        {upload.state === "uploading" ? (
          <UploadProgress name={upload.name} progress={upload.progress} />
        ) : (
          <DropPrompt
            compact={Boolean(compact)}
            hintId={hintId}
            onChoose={() => inputRef.current?.click()}
          />
        )}
        <input
          ref={inputRef}
          type="file"
          accept={COVER_ACCEPT}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // picking the same file again still fires
            if (file) onFile(file);
          }}
        />
      </div>
      {upload.state === "error" && (
        <p role="alert" className="text-sm font-medium text-danger">
          {upload.message}
        </p>
      )}
    </div>
  );
}

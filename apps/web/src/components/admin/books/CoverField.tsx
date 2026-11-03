"use client";

import { type DragEvent, useEffect, useId, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { FormField } from "@/components/form/FormField";
import { BookCover } from "@/components/shop/BookCover";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import type { BookFormValues } from "@/lib/book-form";
import {
  COVER_ACCEPT,
  coverFileProblem,
  UploadError,
  uploadToCloudinary,
} from "@/lib/cloudinary-upload";
import { cn } from "@/lib/utils";

type CustomCover = NonNullable<BookFormValues["customCover"]>;
type Upload =
  | { state: "idle" }
  | { state: "uploading"; progress: number; name: string }
  | { state: "error"; message: string };

function Dropzone({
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
        {busy ? (
          <div className="grid w-full max-w-xs gap-2" aria-live="polite">
            <p className="truncate text-sm text-ink">Uploading {upload.name}…</p>
            <div
              role="progressbar"
              aria-label="Upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(upload.progress * 100)}
              className="h-1.5 overflow-hidden rounded-full bg-surface-sunken"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none"
                style={{ width: `${upload.progress * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            {!compact && (
              <svg aria-hidden viewBox="0 0 24 24" className="size-8 text-ink-muted">
                <path
                  d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <p className="text-sm text-ink">
              <Button
                type="button"
                variant="link"
                onClick={() => inputRef.current?.click()}
                aria-describedby={hintId}
              >
                {compact ? "Replace the image" : "Choose an image"}
              </Button>{" "}
              <span className="text-ink-muted">or drop it here</span>
            </p>
            <p id={hintId} className="text-xs text-ink-muted">
              JPG, PNG or WEBP, up to 5 MB. Portrait (2:3) looks best.
            </p>
          </>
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

/**
 * Cover choice for the book form: the Open Library cover (or the generated one when there
 * isn't any), or a custom image uploaded straight to Cloudinary, with alt text.
 */
export function CoverField() {
  const { control, setValue, getValues } = useFormContext<BookFormValues>();
  const [coverId, customCover, title, authors] = useWatch({
    control,
    name: ["coverId", "customCover", "title", "authors"],
  });
  const [wantCustom, setWantCustom] = useState(customCover !== null);
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  // The last upload, so switching to Open Library and back doesn't lose it.
  const [lastUpload, setLastUpload] = useState<CustomCover | null>(customCover);
  const abort = useRef<AbortController | null>(null);
  const name = useId();

  useEffect(() => () => abort.current?.abort(), []);

  const setCover = (cover: CustomCover | null) =>
    setValue("customCover", cover, { shouldDirty: true });

  const defaultAlt = () => {
    const first = getValues("authors")[0]?.name;
    const t = getValues("title").trim();
    return t ? `Cover of ${t}${first ? ` by ${first}` : ""}` : "";
  };

  const onFile = async (file: File) => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setUpload({ state: "uploading", progress: 0, name: file.name });
    try {
      const signature = await endpoint("admin.uploads.sign", { signal: controller.signal });
      const problem = coverFileProblem(file, signature);
      if (problem) {
        setUpload({ state: "error", message: problem });
        return;
      }
      const image = await uploadToCloudinary(file, signature, {
        signal: controller.signal,
        onProgress: (progress) => setUpload({ state: "uploading", progress, name: file.name }),
      });
      const cover = { ...image, alt: getValues("customCover")?.alt || defaultAlt() };
      setCover(cover);
      setLastUpload(cover);
      setUpload({ state: "idle" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setUpload({
        state: "error",
        message:
          error instanceof UploadError || error instanceof ApiError
            ? error.message
            : "The upload failed. Please try again.",
      });
    }
  };

  const choose = (custom: boolean) => {
    setWantCustom(custom);
    if (!custom) {
      abort.current?.abort();
      setUpload({ state: "idle" });
      setCover(null);
    } else if (lastUpload) {
      setCover(lastUpload);
    }
  };

  const authorNames = authors.map((a) => a.name).join(", ");
  const option = (custom: boolean, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-1.5 text-sm hover:bg-surface-sunken has-focus-visible:outline-2 has-focus-visible:outline-ring">
      <input
        type="radio"
        name={name}
        checked={wantCustom === custom}
        onChange={() => choose(custom)}
        className="mt-0.5 size-3.5 accent-accent"
      />
      <span className="grid">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-xs text-ink-muted">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
      <div className="w-32">
        <BookCover
          // A new source gets a fresh component, so an earlier load error doesn't stick.
          key={customCover?.url ?? coverId ?? "generated"}
          title={title || "Untitled"}
          authorNames={authorNames}
          coverId={coverId}
          imageUrl={customCover?.url}
          sizes="128px"
        />
      </div>

      <div className="grid content-start gap-4">
        <fieldset className="grid gap-1">
          <legend className="mb-1.5 text-sm font-medium text-ink">Cover</legend>
          {coverId
            ? option(false, "Open Library cover", "The cover Open Library has for this edition.")
            : option(
                false,
                "Generated cover",
                "No Open Library cover: the shop draws one from the title and genre.",
              )}
          {option(true, "Custom image", "Upload your own, e.g. a sharper scan.")}
        </fieldset>

        {wantCustom && (
          <div className="grid gap-4">
            <Dropzone
              onFile={(f) => void onFile(f)}
              upload={upload}
              compact={Boolean(customCover)}
            />
            {!customCover && upload.state !== "uploading" && (
              <p className="text-xs text-ink-muted">
                Until an image is uploaded, the book keeps its current cover.
              </p>
            )}
            {customCover && (
              <FormField
                name="customCover.alt"
                label="Alt text"
                required
                hint="What the cover shows, for people using screen readers."
              >
                {(field) => <Input {...field} />}
              </FormField>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

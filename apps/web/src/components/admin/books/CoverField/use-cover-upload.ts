"use client";

import { useEffect, useRef, useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import type { BookFormValues } from "@/lib/book-form/book-form.types";
import { coverFileProblem } from "@/lib/cloudinary-upload/cover-file-problem";
import { uploadToCloudinary } from "@/lib/cloudinary-upload/upload-to-cloudinary";
import { UploadError } from "@/lib/cloudinary-upload/UploadError";

import type { Upload } from "./CoverField.types";

type CustomCover = NonNullable<BookFormValues["customCover"]>;

/** Signed upload straight to Cloudinary; a new file or switching away cancels the last one. */
export function useCoverUpload(onUploaded: (image: Omit<CustomCover, "alt">) => void) {
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const start = async (file: File) => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setUpload({ state: "uploading", progress: 0, name: file.name });
    try {
      const signature = await endpoint("admin.uploads.sign", { signal: controller.signal });
      const problem = coverFileProblem(file, signature);
      if (problem) return setUpload({ state: "error", message: problem });
      const image = await uploadToCloudinary(file, signature, {
        signal: controller.signal,
        onProgress: (progress) => setUpload({ state: "uploading", progress, name: file.name }),
      });
      onUploaded(image);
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

  const cancel = () => {
    abort.current?.abort();
    setUpload({ state: "idle" });
  };

  return { upload, start, cancel };
}

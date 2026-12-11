import type { UploadSignature } from "@shelfwise/shared";
import { z } from "zod";

import { UploadError } from "./UploadError";

export const cloudinaryResponseSchema = z.object({
  public_id: z.string().min(1),
  secure_url: z.url(),
});

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Posts `file` to Cloudinary. XHR rather than fetch, for upload progress (0–1).
 * Abort with `signal` (e.g. the admin picks another file).
 */
export function uploadToCloudinary(
  file: File,
  signature: UploadSignature,
  { onProgress, signal }: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<UploadedImage> {
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.apiKey);
  body.append("timestamp", String(signature.timestamp));
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);
  body.append("allowed_formats", signature.allowedFormats.join(","));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", signature.uploadUrl);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      const parsed = cloudinaryResponseSchema.safeParse(xhr.response);
      if (xhr.status >= 200 && xhr.status < 300 && parsed.success) {
        resolve({ url: parsed.data.secure_url, publicId: parsed.data.public_id });
      } else {
        const message = (xhr.response as { error?: { message?: unknown } } | null)?.error?.message;
        reject(
          new UploadError(
            typeof message === "string" ? message : "The image service didn't accept the upload.",
          ),
        );
      }
    };
    xhr.onerror = () => reject(new UploadError("The upload failed. Check your connection."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

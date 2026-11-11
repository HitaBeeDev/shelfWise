import type { UploadSignature } from "@shelfwise/shared";
import { z } from "zod";

/**
 * Browser → Cloudinary upload with a signature from `POST /admin/uploads/sign`. The file
 * never passes through our API. The signed parameters are exactly `allowed_formats`,
 * `folder` and `timestamp` (apps/api/src/modules/admin/uploads.service.ts); Cloudinary
 * rejects a request whose parameters don't match the signature, so send those three
 * and nothing else.
 */

const MIME_FORMAT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** `accept` attribute for the file input. */
export const COVER_ACCEPT = Object.keys(MIME_FORMAT).join(",");

/** A problem the admin can fix (wrong type, too big), or null when the file is fine. */
export function coverFileProblem(
  file: Pick<File, "type" | "size">,
  rules: Pick<UploadSignature, "allowedFormats" | "maxFileSizeBytes">,
): string | null {
  const format = MIME_FORMAT[file.type];
  if (!format || !rules.allowedFormats.includes(format)) {
    return `Use a ${formatList(rules.allowedFormats)} image.`;
  }
  if (file.size > rules.maxFileSizeBytes) {
    return `The image is ${megabytes(file.size)}; the limit is ${megabytes(rules.maxFileSizeBytes)}.`;
  }
  return null;
}

function formatList(formats: string[]): string {
  const upper = formats.map((f) => f.toUpperCase());
  return upper.length > 1
    ? `${upper.slice(0, -1).join(", ")} or ${upper.at(-1)}`
    : (upper[0] ?? "");
}

function megabytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toLocaleString("en-GB", { maximumFractionDigits: 1 })} MB`;
}

const cloudinaryResponseSchema = z.object({
  public_id: z.string().min(1),
  secure_url: z.url(),
});

export interface UploadedImage {
  url: string;
  publicId: string;
}

export class UploadError extends Error {}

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

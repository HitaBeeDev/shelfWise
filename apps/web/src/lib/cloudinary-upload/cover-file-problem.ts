import type { UploadSignature } from "@shelfwise/shared";

import { formatList } from "./format-list";
import { megabytes } from "./megabytes";

/**
 * Cloudinary rejects a request whose parameters don't match the signature, so send exactly
 * `allowed_formats`, `folder` and `timestamp` (see the API's uploads.service.ts).
 */

export const MIME_FORMAT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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

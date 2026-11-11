import { createHash } from "node:crypto";

import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { UploadSignature } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";

/** What a custom cover may be. Cloudinary enforces the formats (they are signed). */
export const COVER_FORMATS = ["jpg", "png", "webp"];
/**
 * Checked by the browser before uploading. Cloudinary's signed upload API has no per-request
 * size limit, so the hard cap is the account's own upload limit (10 MB on the free plan).
 */
export const COVER_MAX_BYTES = 5 * 1024 * 1024;

interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function parseCloudinaryUrl(url: string): CloudinaryCredentials {
  const parsed = new URL(url);
  return {
    cloudName: parsed.hostname,
    apiKey: decodeURIComponent(parsed.username),
    apiSecret: decodeURIComponent(parsed.password),
  };
}

/**
 * Cloudinary's upload signature: the signed parameters sorted by name, joined as
 * `a=1&b=2`, the API secret appended, SHA-1 in hex. `file`, `api_key`, `cloud_name`
 * and `resource_type` are never signed.
 */
export function cloudinarySignature(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1")
    .update(payload + apiSecret)
    .digest("hex");
}

/**
 * Signs a direct browser → Cloudinary upload for a custom cover. The file never passes
 * through the API; the browser posts it with these values (apps/web/src/lib/cloudinary-upload.ts).
 * The signature is valid for one hour (Cloudinary checks `timestamp`).
 */
@Injectable()
export class UploadsService {
  private readonly credentials: CloudinaryCredentials | null;
  private readonly folder: string;

  constructor(config: AppConfig) {
    const url = config.env.CLOUDINARY_URL;
    this.credentials = url ? parseCloudinaryUrl(url) : null;
    this.folder = `shelfwise/${config.env.NODE_ENV === "production" ? "prod" : "dev"}/covers`;
  }

  signCoverUpload(now: Date = new Date()): UploadSignature {
    if (!this.credentials) {
      throw new ServiceUnavailableException("Cover uploads aren't set up (CLOUDINARY_URL).");
    }
    const { cloudName, apiKey, apiSecret } = this.credentials;
    const timestamp = Math.floor(now.getTime() / 1000);
    const signed = {
      allowed_formats: COVER_FORMATS.join(","),
      folder: this.folder,
      timestamp,
    };
    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      apiKey,
      timestamp,
      signature: cloudinarySignature(signed, apiSecret),
      folder: this.folder,
      allowedFormats: COVER_FORMATS,
      maxFileSizeBytes: COVER_MAX_BYTES,
    };
  }
}

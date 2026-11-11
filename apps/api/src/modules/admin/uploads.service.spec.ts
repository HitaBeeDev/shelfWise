import { uploadSignatureSchema } from "@shelfwise/shared";

import type { AppConfig } from "../../config/config.module.js";
import type { Env } from "../../config/env.js";
import {
  cloudinarySignature,
  COVER_FORMATS,
  parseCloudinaryUrl,
  UploadsService,
} from "./uploads.service.js";

const config = (env: Partial<Env>) => ({ env }) as unknown as AppConfig;
const URL_ = "cloudinary://123456789:s3cr3t@demo-cloud";

describe("cover upload signing", () => {
  it("parses CLOUDINARY_URL", () => {
    expect(parseCloudinaryUrl(URL_)).toEqual({
      cloudName: "demo-cloud",
      apiKey: "123456789",
      apiSecret: "s3cr3t",
    });
  });

  it("matches Cloudinary's documented signature example", () => {
    // https://cloudinary.com/documentation/authentication_signatures
    expect(
      cloudinarySignature(
        {
          eager: "w_400,h_300,c_pad|w_260,h_200,c_crop",
          public_id: "sample_image",
          timestamp: 1315060510,
        },
        "abcd",
      ),
    ).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("signs folder, timestamp and allowed formats for a direct upload", () => {
    const service = new UploadsService(config({ CLOUDINARY_URL: URL_, NODE_ENV: "development" }));
    const result = service.signCoverUpload(new Date("2026-11-11T12:00:00.500Z"));
    expect(uploadSignatureSchema.parse(result)).toEqual({
      uploadUrl: "https://api.cloudinary.com/v1_1/demo-cloud/image/upload",
      apiKey: "123456789",
      timestamp: 1_794_398_400,
      signature: cloudinarySignature(
        {
          allowed_formats: "jpg,png,webp",
          folder: "shelfwise/dev/covers",
          timestamp: 1_794_398_400,
        },
        "s3cr3t",
      ),
      folder: "shelfwise/dev/covers",
      allowedFormats: COVER_FORMATS,
      maxFileSizeBytes: 5 * 1024 * 1024,
    });
    expect(JSON.stringify(result)).not.toContain("s3cr3t");
  });

  it("uses a separate folder in production", () => {
    const service = new UploadsService(config({ CLOUDINARY_URL: URL_, NODE_ENV: "production" }));
    expect(service.signCoverUpload().folder).toBe("shelfwise/prod/covers");
  });

  it("503s when Cloudinary isn't configured", () => {
    const service = new UploadsService(config({ NODE_ENV: "development" }));
    expect(() => service.signCoverUpload()).toThrow(
      expect.objectContaining({ status: 503 }) as Error,
    );
  });
});

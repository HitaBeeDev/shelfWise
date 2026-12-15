import { readFileSync } from "node:fs";
import path from "node:path";

import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { onnxRuntimeCommon, onnxRuntimeDir, onnxRuntimeLink } from "./scripts/onnx-runtime-dir.mjs";

const dependencies = (path: string) =>
  Object.keys(
    (
      JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as {
        dependencies: Record<string, string>;
      }
    ).dependencies,
  );

/**
 * The API's own runtime packages stay plain `require`s (Nest loads optional modules
 * lazily). Ones the website also uses (React, zod, shared) stay bundled: one copy each.
 * Next already transpiles rxjs.
 */
const websitePackages = new Set([...dependencies("./package.json"), "rxjs"]);
const apiPackages = dependencies("../api/package.json").filter((n) => !websitePackages.has(n));

// Relative to this app, wherever pnpm put it (scripts/onnx-runtime-dir.mjs).
const ONNX = path.relative(import.meta.dirname, onnxRuntimeDir());

const cloudinaryCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const nextConfig: NextConfig = {
  // Cache Components + Partial Prefetching give book pages ISR on demand: pages not
  // listed in generateStaticParams get the App Shell first, then the rendered page is
  // cached by tag (see src/lib/server-api.ts). `dynamicParams` doesn't exist in this mode.
  cacheComponents: true,
  outputFileTracingRoot: new URL("../..", import.meta.url).pathname,
  // The API (src/app/api/v1) runs from its compiled dist, not through the bundler: Nest
  // needs its decorator metadata, and ONNX Runtime and Prisma load native files.
  serverExternalPackages: ["@shelfwise/api", ...apiPackages],
  // Loaded by computed paths the tracer can't follow: the search model, and ONNX Runtime
  // with only its Linux x64 binding (Vercel's platform; all of them are ~290 MB).
  outputFileTracingIncludes: {
    "/api/v1/*": [
      "../api/models/**/*",
      `${ONNX}/{package.json,dist/**,lib/**,bin/napi-v6/linux/x64/**}`,
      path.relative(import.meta.dirname, onnxRuntimeLink()),
      path.relative(import.meta.dirname, onnxRuntimeCommon().link),
      `${path.relative(import.meta.dirname, onnxRuntimeCommon().dir)}/**`,
    ],
  },
  partialPrefetching: true,
  experimental: {
    // Three root layouts ([lang], admin, design) so <html lang> follows the URL: a URL
    // outside all of them gets app/global-not-found.tsx.
    globalNotFound: true,
    // The stylesheet goes into the HTML: one render-blocking request less on first load.
    inlineCss: true,
  },
  images: {
    // Covers are requested by id and never change, so an optimized copy can live long;
    // a miss means a slow round trip to Open Library.
    minimumCacheTTL: 2_592_000,
    remotePatterns: [
      // Open Library covers, always requested by cover id (/b/id/{coverId}-M.jpg), never by ISBN.
      { protocol: "https", hostname: "covers.openlibrary.org", pathname: "/b/id/**" },
      // Author portraits from Wikimedia Commons, both of its image hosts.
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
      { protocol: "https", hostname: "thumb.wikimedia.org", pathname: "/wikipedia/commons/**" },
      // Custom covers uploaded in the admin panel; scoped to our Cloudinary account.
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: cloudinaryCloud ? `/${cloudinaryCloud}/**` : "/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Source maps upload only when SENTRY_AUTH_TOKEN is set (CI, Phase 20/21).
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});

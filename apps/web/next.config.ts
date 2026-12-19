import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const cloudinaryCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const nextConfig: NextConfig = {
  // Cache Components + Partial Prefetching give book pages ISR on demand: pages not
  // listed in generateStaticParams get the App Shell first, then the rendered page is
  // cached by tag (see src/lib/server-api.ts). `dynamicParams` doesn't exist in this mode.
  cacheComponents: true,
  outputFileTracingRoot: new URL("../..", import.meta.url).pathname,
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

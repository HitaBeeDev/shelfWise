const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

type Sentry = typeof import("@sentry/nextjs");
let sentry: Sentry | undefined;

// Loaded after hydration, and not at all without a DSN: the SDK was the largest
// script on every page.
if (dsn) {
  void import("@sentry/nextjs").then((loaded) => {
    sentry = loaded;
    loaded.init({
      dsn,
      environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
      tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1,
      // No PII: no user info, cookies (refresh token), headers (access token) or bodies (addresses).
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
      },
    });
  });
}

export function onRouterTransitionStart(
  ...args: Parameters<Sentry["captureRouterTransitionStart"]>
) {
  sentry?.captureRouterTransitionStart(...args);
}

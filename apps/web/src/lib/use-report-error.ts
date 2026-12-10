import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export function useReportError(error: unknown) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
}

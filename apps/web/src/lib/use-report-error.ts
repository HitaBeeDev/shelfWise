import { useEffect } from "react";

import { reportError } from "./report-error";

export function useReportError(error: unknown) {
  useEffect(() => {
    reportError(error);
  }, [error]);
}

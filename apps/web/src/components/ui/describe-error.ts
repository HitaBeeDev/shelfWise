import type { TFunction } from "@/i18n/messages/messages.types";
import { ApiError } from "@/lib/api-error";

export function describeError(
  error: unknown,
  t: TFunction,
  localize: (message: string) => string,
): { message: string; reference?: string } {
  if (error instanceof ApiError) {
    return {
      message: error.isNetworkError
        ? localize(error.message)
        : error.statusCode >= 500
          ? t("error.serverProblem")
          : localize(error.message),
      reference: error.requestId,
    };
  }
  // Server Component errors arrive with a digest instead of a message (no leaked details).
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return { message: t("error.loading"), reference: error.digest };
  }
  return { message: t("error.loading") };
}

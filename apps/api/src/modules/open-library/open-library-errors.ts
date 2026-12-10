/** A request to Open Library failed: retries used up, an answer not worth retrying, or no slot. */
export class OpenLibraryUnavailableError extends Error {}

/** The deployment's shared request budget has no slot soon enough (MAX_WAIT_MS). */
export class OpenLibraryBusyError extends Error {}

/** Down or busy: callers fall back to the shop's own books instead of failing. */
export function isOpenLibraryOutage(
  error: unknown,
): error is OpenLibraryUnavailableError | OpenLibraryBusyError {
  return error instanceof OpenLibraryUnavailableError || error instanceof OpenLibraryBusyError;
}

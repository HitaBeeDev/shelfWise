const pending = new Set<Promise<void>>();

/**
 * Work that outlives the request that started it: inline jobs (JOBS_INLINE) and the demo
 * gateway's delayed webhooks. A serverless function is frozen once its response is sent,
 * so the website's API route waits on `backgroundIdle()` after responding (Next's
 * `after()`). In a long-running process this only keeps a list.
 */
export function inBackground(work: Promise<unknown>): void {
  const tracked: Promise<void> = work
    .then(
      () => undefined,
      () => undefined,
    )
    .finally(() => pending.delete(tracked));
  pending.add(tracked);
}

/** Resolves once nothing is pending, including work started by work that was. */
export async function backgroundIdle(): Promise<void> {
  while (pending.size > 0) await Promise.all(pending);
}

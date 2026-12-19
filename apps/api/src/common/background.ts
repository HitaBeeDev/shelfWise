const pending = new Set<Promise<void>>();

/** Inline jobs (JOBS_INLINE) that outlive the request that started them. */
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

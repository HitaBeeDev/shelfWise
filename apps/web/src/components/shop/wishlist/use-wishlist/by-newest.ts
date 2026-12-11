export const byNewest = (a: { addedAt: string }, b: { addedAt: string }) =>
  b.addedAt.localeCompare(a.addedAt);

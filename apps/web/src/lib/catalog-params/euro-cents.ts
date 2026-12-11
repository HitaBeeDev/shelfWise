export const euroCents = (value: string | undefined) => {
  const n = Number(value?.replace(",", "."));
  return value && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
};

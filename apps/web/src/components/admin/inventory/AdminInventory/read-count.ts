export function readCount(value: string, min: number): number | null {
  const n = Number(value.trim());
  return value.trim() !== "" && Number.isInteger(n) && n >= min && n <= 100_000 ? n : null;
}

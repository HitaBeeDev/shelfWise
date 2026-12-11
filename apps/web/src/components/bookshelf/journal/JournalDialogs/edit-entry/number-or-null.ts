export function numberOrNull(value: string) {
  return value === "" ? null : Number(value);
}

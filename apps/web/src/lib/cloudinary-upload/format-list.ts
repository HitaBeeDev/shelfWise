export function formatList(formats: string[]): string {
  const upper = formats.map((f) => f.toUpperCase());
  return upper.length > 1
    ? `${upper.slice(0, -1).join(", ")} or ${upper.at(-1)}`
    : (upper[0] ?? "");
}

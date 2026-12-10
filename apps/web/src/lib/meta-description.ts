export function metaDescription(text: string): string | undefined {
  return (text.length > 160 ? `${text.slice(0, 157)}…` : text) || undefined;
}

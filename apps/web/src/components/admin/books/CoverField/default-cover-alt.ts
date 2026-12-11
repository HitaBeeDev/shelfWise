/** "Cover of Title by First Author", or nothing until there's a title. */
export function defaultCoverAlt(title: string, firstAuthor: string | undefined) {
  const t = title.trim();
  return t ? `Cover of ${t}${firstAuthor ? ` by ${firstAuthor}` : ""}` : "";
}

import { cloneElement, Fragment, type ReactElement, type ReactNode } from "react";

/** Elements for the `<tag>…</tag>` parts of a message (see `richText`). */
export type RichTags = Record<string, ReactElement | ((chunk: string) => ReactNode)>;

/**
 * "<link>Sign in</link> to review" → ["", <a>Sign in</a>, " to review"]: each tagged part
 * becomes its element with the text inside (an element is cloned, a function is called).
 */
export function richText(text: string, tags: RichTags): ReactNode {
  const parts: ReactNode[] = [];
  const pattern = /<(\w+)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, name = "", chunk = ""] = match;
    parts.push(text.slice(last, match.index));
    const tag = tags[name];
    if (!tag) parts.push(chunk);
    else if (typeof tag === "function")
      parts.push(<Fragment key={parts.length}>{tag(chunk)}</Fragment>);
    else parts.push(cloneElement(tag, { key: parts.length }, chunk));
    last = match.index + whole.length;
  }
  parts.push(text.slice(last));
  return parts;
}

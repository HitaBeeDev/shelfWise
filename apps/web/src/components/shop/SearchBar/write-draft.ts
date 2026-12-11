import { draftListeners, drafts } from "./SearchBar.constants";

export function writeDraft(key: string | undefined, text: string) {
  if (!key || drafts.get(key) === text) return;
  drafts.set(key, text);
  draftListeners.forEach((listener) => listener(key));
}

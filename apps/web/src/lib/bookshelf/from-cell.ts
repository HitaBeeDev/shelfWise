import { FORMULA } from "./bookshelf.constants";

export function fromCell(value: string): string {
  const v = value.trim();
  return v.startsWith("'") && FORMULA.test(v.slice(1)) ? v.slice(1) : v;
}

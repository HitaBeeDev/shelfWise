export type Stage =
  { kind: "idle" } | { kind: "adding" } | { kind: "done"; added: number; failed: number };

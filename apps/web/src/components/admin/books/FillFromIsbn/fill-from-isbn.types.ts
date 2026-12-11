export type Result =
  | { kind: "filled"; message: string; missingAuthors: string[] }
  | { kind: "error"; message: string };

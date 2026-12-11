export type CircleComposition = "profiles" | "directory" | "list";

export const circleComposition = (count: number): CircleComposition =>
  count <= 3 ? "profiles" : count <= 12 ? "directory" : "list";

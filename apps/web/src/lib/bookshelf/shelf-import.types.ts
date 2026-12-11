export interface ImportProblem {
  /** 1-based line in the file (the header is line 1). */
  line: number;
  message: string;
}

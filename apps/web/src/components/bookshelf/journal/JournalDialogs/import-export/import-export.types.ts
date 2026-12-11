import type { readShelfCsv } from "@/lib/bookshelf/read-shelf-csv";
import type { ImportProblem } from "@/lib/bookshelf/shelf-import.types";

export interface ReadyFile {
  name: string;
  rows: ReturnType<typeof readShelfCsv>["rows"];
  problems: ImportProblem[];
}

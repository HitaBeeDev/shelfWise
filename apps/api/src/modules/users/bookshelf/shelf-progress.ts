import { BadRequestException } from "@nestjs/common";
import type { ShelfUpdateInput } from "@shelfwise/shared";

import { addDays, berlinDate } from "../../../common/berlin-days.js";
import { applyStatus, type Progress, progressProblem } from "./bookshelf-rules.js";
import { day, toDate } from "./shelf-dates.js";

type ProgressInput = Pick<ShelfUpdateInput, "status" | "startedOn" | "finishedOn" | "currentPage">;

export const NO_PROGRESS: Progress = {
  status: null,
  startedOn: null,
  finishedOn: null,
  currentPage: null,
};

export const progressOf = (row: {
  status: Progress["status"];
  startedOn: Date | null;
  finishedOn: Date | null;
  currentPage: number | null;
}): Progress => ({
  status: row.status,
  startedOn: day(row.startedOn),
  finishedOn: day(row.finishedOn),
  currentPage: row.currentPage,
});

/**
 * The entry's reading progress after this change, validated as a whole: dates in order,
 * the page within the book, nothing later than the shop's tomorrow (a day's grace for
 * readers in later time zones).
 */
export function nextProgress(
  current: Progress,
  input: ProgressInput,
  pages: number | null,
): Progress {
  const today = berlinDate(new Date());
  const progress = applyStatus(
    current,
    {
      status: input.status,
      startedOn: input.startedOn,
      finishedOn: input.finishedOn,
      currentPage: input.currentPage,
    },
    today,
    pages,
  );
  const problem = progressProblem(progress, pages, addDays(today, 1));
  if (problem) throw new BadRequestException(problem);
  return progress;
}

export const progressData = (p: Progress) => ({
  status: p.status,
  startedOn: toDate(p.startedOn),
  finishedOn: toDate(p.finishedOn),
  currentPage: p.currentPage,
});

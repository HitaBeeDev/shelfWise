import { listeners } from "./recent-searches.constants";

export const notify = () => {
  for (const listener of listeners) listener();
};

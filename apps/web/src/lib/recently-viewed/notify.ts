import { listeners } from "./recently-viewed.constants";

export const notify = () => {
  for (const listener of listeners) listener();
};

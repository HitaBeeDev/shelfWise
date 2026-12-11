import { homeCollections } from "./home/collections";
import { homeStatement } from "./home/statement";

/** The home page (docs/DESIGN.md "Home page"). */
export const home = {
  ...homeStatement,
  ...homeCollections,
};

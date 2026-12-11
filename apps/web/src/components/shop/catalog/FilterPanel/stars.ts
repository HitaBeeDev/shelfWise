import { Option } from "./FilterPanel.types";

export const stars = (n: string): Option => ({
  label: { msg: "filter.starsUp", vars: { n } },
  params: { rating: n },
});

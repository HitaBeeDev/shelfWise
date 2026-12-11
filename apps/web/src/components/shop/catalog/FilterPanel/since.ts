import { Option } from "./FilterPanel.types";

export const since = (year: string): Option => ({
  label: { msg: "filter.since", vars: { year } },
  params: { after: year },
});

import { count } from "./DashboardKpis.constants";

export function plural(n: number, one: string, many: string) {
  return `${count.format(n)} ${n === 1 ? one : many}`;
}

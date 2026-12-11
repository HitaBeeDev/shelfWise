import { OrderFilters } from "./order-filters.types";

export const hasOrderFilters = (f: OrderFilters) => Boolean(f.q || f.status || f.from || f.to);

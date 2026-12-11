import { adminKeys } from "../query-keys/admin-keys";

export const ordersPrefix = [...adminKeys.all, "orders"] as const;

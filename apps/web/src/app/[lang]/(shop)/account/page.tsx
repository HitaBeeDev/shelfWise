import { redirect } from "next/navigation";

import { routes } from "@/lib/routes";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

/** /account is where sign-in lands; orders are the account's home for now. */
export default function AccountPage() {
  redirect(routes.accountOrders());
}

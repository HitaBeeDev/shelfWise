import { AccountFrame } from "@/components/account/AccountFrame";

/**
 * Private pages can't be prerendered: what they show depends on who is signed in, which
 * only the browser knows (access token in memory). So the whole subtree opts out of the
 * instant-navigation / static-shell validation instead of rendering an empty shell.
 */
export const instant = false;

/**
 * The data loads on the client because the access token lives in browser memory; the API
 * checks every request again.
 */
export default function AccountLayout({ children }: LayoutProps<"/[lang]/account">) {
  return <AccountFrame>{children}</AccountFrame>;
}

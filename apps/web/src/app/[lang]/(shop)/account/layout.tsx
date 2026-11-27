import { AccountNav } from "@/components/account/AccountNav";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Private pages can't be prerendered: what they show depends on who is signed in, which
 * only the browser knows (access token in memory). So the whole subtree opts out of the
 * instant-navigation / static-shell validation instead of rendering an empty shell.
 */
export const instant = false;

/**
 * Everything under /account needs a signed-in user. The data loads on the client (the
 * access token lives in browser memory); the API checks every request again.
 */
export default function AccountLayout({ children }: LayoutProps<"/[lang]/account">) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[12rem_1fr]">
      <AccountNav />
      <ProtectedRoute fallback={<Skeleton className="h-96 w-full" />}>{children}</ProtectedRoute>
    </div>
  );
}

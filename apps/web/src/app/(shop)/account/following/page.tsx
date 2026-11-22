import type { Metadata } from "next";

import { FollowingView } from "@/components/account/FollowingView";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Following",
  robots: { index: false, follow: false },
};

export default function FollowingPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Following</h1>
        <p className="max-w-2xl text-ink-muted">
          Authors you follow. We email you once for each new book of theirs that arrives in the
          shop; unfollow to stop.
        </p>
      </div>
      <FollowingView />
    </div>
  );
}

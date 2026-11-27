import { FollowingView } from "@/components/account/FollowingView";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.following");

export default function FollowingPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.following" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.following" />
        </p>
      </div>
      <FollowingView />
    </div>
  );
}

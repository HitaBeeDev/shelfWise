"use client";

import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

import { useFollow } from "./use-follow";

/**
 * ★ "Follow" on the author page (CHECKLIST 25.5): a toggle (`aria-pressed`). Following
 * means one email per new book of theirs in the shop; the line under it says so. Signed
 * out, it goes to sign in and back here.
 */
export function FollowAuthorButton({ slug, name }: { slug: string; name: string }) {
  const follow = useFollow(slug);
  const router = useRouter();
  const pathname = usePathname();

  const onClick = () => {
    if (!follow.signedIn) router.push(routes.signIn(pathname));
    else follow.toggle();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button
        type="button"
        size="sm"
        variant={follow.following ? "secondary" : "primary"}
        onClick={onClick}
        disabled={follow.isLoading}
        aria-pressed={follow.signedIn ? follow.following : undefined}
        aria-label={
          follow.signedIn
            ? `${follow.following ? "Unfollow" : "Follow"} ${name}`
            : `Sign in to follow ${name}`
        }
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          {follow.following ? (
            <path
              d="M3.5 8.5l3 3 6-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M8 3v10M3 8h10"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </svg>
        {follow.following ? "Following" : "Follow"}
      </Button>
      <p className="text-sm text-ink-muted" aria-live="polite">
        {follow.following
          ? "We'll email you when a new book of theirs arrives."
          : "Get an email when a new book of theirs arrives."}
      </p>
    </div>
  );
}

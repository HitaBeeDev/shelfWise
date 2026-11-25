"use client";

import Link from "next/link";

import { useUser } from "@/components/providers/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";

/**
 * The account entry: a person icon with "Sign in", or with the signed-in user's first
 * name, linking to their account. Below sm only the icon shows; the label stays for
 * screen readers.
 */
export function AccountLink() {
  const { user, status } = useUser();

  if (status === "loading") return <Skeleton className="h-4 w-14" />;

  const firstName = user?.name.split(" ")[0];
  return (
    <Link
      href={user ? routes.account() : routes.signIn()}
      aria-label={user ? `Your account (${firstName ?? "signed in"})` : "Sign in"}
      className="flex h-10 items-center gap-1.5 rounded-sm px-2 text-sm font-medium text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
        <circle cx="10" cy="7" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M3.75 17c.9-3.1 3.3-4.75 6.25-4.75s5.35 1.65 6.25 4.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="hidden max-w-24 truncate sm:inline">{firstName ?? "Sign in"}</span>
    </Link>
  );
}

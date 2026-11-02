"use client";

import Link from "next/link";

import { useUser } from "@/components/providers/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";

/** "Sign in", or the signed-in user's first name linking to their account. */
export function AccountLink() {
  const { user, status } = useUser();

  if (status === "loading") return <Skeleton className="h-4 w-14" />;

  const firstName = user?.name.split(" ")[0];
  return (
    <Link
      href={user ? routes.account() : routes.signIn()}
      className="rounded-sm px-2 py-1.5 text-sm font-medium text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
    >
      {firstName ? <span className="max-w-24 truncate">{firstName}</span> : "Sign in"}
    </Link>
  );
}

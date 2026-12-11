"use client";

import Link from "next/link";

import { useAuth } from "@/components/providers/auth/use-auth";
import { useUser } from "@/components/providers/auth/use-user";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { routes } from "@/lib/routes";

export function SidebarFooter() {
  const { user } = useUser();
  const { signOut } = useAuth();
  return (
    <div className="grid gap-3 border-t border-line pt-4 text-sm">
      {user && (
        <p className="truncate text-ink-muted" title={user.email}>
          {user.name}
        </p>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Link href={routes.home()} className="text-accent underline-offset-4 hover:underline">
          View shop
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
        >
          Sign out
        </button>
      </div>
      <ThemeToggle />
    </div>
  );
}

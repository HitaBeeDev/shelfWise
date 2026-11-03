"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Drawer } from "@/components/ui/Drawer";
import { Skeleton } from "@/components/ui/Skeleton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { routes } from "@/lib/routes";

import { AdminNav } from "./AdminNav";
import { LiveFeedButton } from "./feed/LiveFeed";
import { OrderFeedProvider } from "./feed/OrderFeedProvider";

function Brand() {
  return (
    <Link
      href={routes.admin.dashboard()}
      className="flex items-baseline gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">Shelfwise</span>
      <span className="text-xs font-semibold tracking-wider text-accent uppercase">Admin</span>
    </Link>
  );
}

function SidebarFooter() {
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

/**
 * The admin frame: sidebar on desktop, top bar + drawer on small screens. Admins only
 * (customers see "No access"); the API checks the role on every request regardless.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <OrderFeedProvider>
      <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[15rem_1fr]">
        <a
          href="#admin-main"
          className="sr-only rounded-sm bg-ink px-3 py-2 text-sm text-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to content
        </a>

        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line bg-surface p-4 lg:flex">
          <Brand />
          <LiveFeedButton />
          <div className="flex-1 overflow-y-auto">
            <AdminNav />
          </div>
          <SidebarFooter />
        </aside>

        {/* Small screens: top bar with a menu */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
          <Brand />
          <div className="flex items-center gap-1">
            <LiveFeedButton compact />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm font-medium text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
            >
              <svg aria-hidden viewBox="0 0 20 20" className="size-5">
                <path
                  d="M3 6h14M3 10h14M3 14h14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              Menu
            </button>
          </div>
        </header>
        <Drawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          title="Admin"
          side="left"
          footer={<SidebarFooter />}
        >
          <AdminNav onNavigate={() => setMenuOpen(false)} />
        </Drawer>

        <main id="admin-main" className="min-w-0 flex-1 bg-paper px-4 py-8 sm:px-8">
          <ProtectedRoute role="ADMIN" fallback={<Skeleton className="h-96 w-full" />}>
            {children}
          </ProtectedRoute>
        </main>
      </div>
    </OrderFeedProvider>
  );
}

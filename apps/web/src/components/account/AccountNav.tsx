"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/providers/AuthProvider";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: routes.accountOrders(), label: "My orders" },
  { href: routes.accountWishlist(), label: "Wishlist" },
  { href: routes.accountBookshelf(), label: "Bookshelf" },
  { href: routes.accountFollowing(), label: "Following" },
  { href: routes.accountSpecialOrders(), label: "Special orders" },
  { href: routes.accountAddresses(), label: "Addresses" },
  { href: routes.accountPaymentMethods(), label: "Payment methods" },
  { href: routes.accountGiftCards(), label: "Gift cards & credit" },
  { href: routes.accountSupport(), label: "Support" },
  { href: routes.accountSettings(), label: "Settings" },
];

export function AccountNav() {
  const pathname = usePathname();
  const { signOut } = useAuth();
  return (
    <nav aria-label="Account" className="grid content-start gap-1 lg:sticky lg:top-24">
      <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">Account</p>
      {LINKS.map((link) => {
        const active = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-sm px-2 py-1.5 text-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring",
              "aria-[current=page]:bg-ink aria-[current=page]:text-paper",
            )}
          >
            {link.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-2 rounded-sm px-2 py-1.5 text-left text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        Sign out
      </button>
    </nav>
  );
}

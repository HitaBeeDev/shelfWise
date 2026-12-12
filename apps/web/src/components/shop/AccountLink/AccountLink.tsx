"use client";

import { useAuth } from "@/components/providers/auth/use-auth";
import { useUser } from "@/components/providers/auth/use-user";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client/use-t";
import { firstName } from "@/lib/first-name";
import { cn } from "@/lib/utils";

import { NavDisclosure } from "../nav/NavDisclosure/NavDisclosure";
import { rowClass } from "./account-menu.constants";
import { AccountGreeting } from "./AccountGreeting";
import { AccountMenuSections } from "./AccountMenuSections";
import { PersonIcon } from "./PersonIcon";
import { SignInLink } from "./SignInLink";
import { SignOutIcon } from "./SignOutIcon";

/** No email address in the menu: it's often on screen while the shop is demonstrated. */
export function AccountLink() {
  const { user, status, hasRole } = useUser();
  const { signOut } = useAuth();
  const t = useT();

  if (status === "loading") return <Skeleton className="h-4 w-14" />;
  if (!user) return <SignInLink />;

  const name = firstName(user.name) ?? user.name;
  return (
    <NavDisclosure
      align="end"
      tone="paper"
      // Phones: the icon alone, so the header fits a 320px screen.
      buttonClassName="max-sm:w-11 max-sm:justify-center"
      chevronClassName="max-sm:hidden"
      ariaLabel={t("account.menuFor", { name })}
      // Phones: placed against the header, not the icon, so it never runs off the left edge.
      rootClassName="max-sm:static"
      // On a short window the menu scrolls inside itself rather than running off the page.
      panelClassName="max-sm:right-4 max-sm:mt-0 w-[17rem] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain"
      label={
        <>
          <PersonIcon />
          <span className="hidden max-w-24 truncate sm:inline md:hidden lg:inline">{name}</span>
        </>
      }
    >
      <AccountGreeting name={name} />
      <AccountMenuSections isAdmin={hasRole("ADMIN")} />
      <div className="border-t border-line py-1">
        <button
          type="button"
          onClick={() => void signOut()}
          className={cn(rowClass, "w-full justify-between text-ink-muted hover:text-ink")}
        >
          {t("account.signOut")}
          <SignOutIcon />
        </button>
      </div>
    </NavDisclosure>
  );
}

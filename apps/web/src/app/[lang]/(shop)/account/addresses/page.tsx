import { AddressBook } from "@/components/account/addresses/AddressBook";
import { EditionNav } from "@/components/account/edition/EditionNav";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.addresses");

/**
 * ★ Account → Addresses: a utility, so the plainest page of the edition. The same width
 * and index row as the other account pages ("Account settings" marked), a small sans
 * heading with the vermilion stop, then the address book. See docs/DESIGN.md "Account".
 */
export default function AddressesPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <header className="grid gap-1.5 pt-6 pb-5 md:pt-8">
        <p className="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
          <T k="wishPage.kicker" />
          <span aria-hidden className="px-1.5 font-normal">
            /
          </span>
          <T k="edition.nav.settings" />
        </p>
        <h1 className="text-[clamp(2.25rem,1.9rem+1vw,2.625rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
          <T k="accountPage.addresses" />
          <span className="text-vermilion">.</span>
        </h1>
        <p className="text-ink-muted">
          <T k="accountIntro.addresses" />
        </p>
      </header>
      <EditionNav />
      <AddressBook />
    </div>
  );
}

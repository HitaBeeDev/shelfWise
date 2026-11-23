import type { Metadata } from "next";

import { AddressBook } from "@/components/account/AddressBook";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Addresses",
  robots: { index: false, follow: false },
};

export default function AddressesPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Addresses</h1>
        <p className="max-w-2xl text-ink-muted">
          Addresses you can pick at checkout, for shipping or billing. The default one is filled in
          for you.
        </p>
      </div>
      <AddressBook />
    </div>
  );
}

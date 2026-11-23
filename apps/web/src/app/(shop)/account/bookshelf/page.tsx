import type { Metadata } from "next";

import { BookshelfView } from "@/components/bookshelf/BookshelfView";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Bookshelf",
  robots: { index: false, follow: false },
};

export default function BookshelfPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Bookshelf</h1>
        <p className="max-w-2xl text-ink-muted">
          What you want to read, are reading and have read, from here or anywhere. Private to you.
          Buying a book doesn&apos;t mark it read.
        </p>
      </div>
      <BookshelfView />
    </div>
  );
}

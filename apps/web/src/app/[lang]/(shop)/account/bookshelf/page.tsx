import { EditionMotion } from "@/components/account/edition/EditionMotion";
import { EditionNav } from "@/components/account/edition/EditionNav";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { BookshelfJournal } from "@/components/bookshelf/journal/BookshelfJournal";
import { JournalMasthead } from "@/components/bookshelf/journal/JournalMasthead";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.bookshelf");

/**
 * ★ Account → Bookshelf, "Between the pages." (CHECKLIST 25.6): the reader's journal in
 * the Reader's Edition (same width, masthead voice and index row as the overview,
 * Bookshelf marked): the year's reading challenge, the shelves by status, and the
 * library tools. See docs/DESIGN.md "Account".
 */
export default function BookshelfPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <WishlistMotion />
      <JournalMasthead />
      <EditionNav />
      <BookshelfJournal />
    </div>
  );
}

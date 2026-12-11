import { EditionMotion } from "@/components/account/edition/motion/EditionMotion";
import { EditionNav } from "@/components/account/edition/nav/EditionNav";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { BookshelfJournal } from "@/components/bookshelf/journal/BookshelfJournal/BookshelfJournal";
import { JournalMasthead } from "@/components/bookshelf/journal/JournalMasthead/JournalMasthead";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.bookshelf");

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

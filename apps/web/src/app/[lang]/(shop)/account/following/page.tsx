import { Suspense } from "react";

import { EditionMotion } from "@/components/account/edition/EditionMotion";
import { EditionNav } from "@/components/account/edition/EditionNav";
import { FollowingMasthead } from "@/components/account/following/FollowingMasthead";
import { loadStarterWriters } from "@/components/account/following/starter-data";
import { WritersCircle } from "@/components/account/following/WritersCircle";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.following");

/**
 * ★ Account → Following, "Behind the words." (CHECKLIST 25.5): the Writers' Circle in
 * the Reader's Edition. The suggested writers are public catalog data, read on the
 * server from cached collections and streamed in (not awaited), so the reader's own
 * circle never waits for them; if the catalog can't be reached the directory says so.
 * This is where the new-book email's "Stop following" link lands.
 */
export default function FollowingPage() {
  const starters = loadStarterWriters().catch(() => null);
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <WishlistMotion />
      <FollowingMasthead />
      <EditionNav />
      <Suspense>
        <WritersCircle starters={starters} />
      </Suspense>
    </div>
  );
}

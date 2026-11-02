import Link from "next/link";

import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20">
      <EmptyState
        title="This page isn't on our shelves"
        description="The link may be old, or the book is no longer in the catalog."
        action={
          <Link href="/" className={buttonClasses({ variant: "secondary" })}>
            Back to the shop
          </Link>
        }
      />
    </main>
  );
}

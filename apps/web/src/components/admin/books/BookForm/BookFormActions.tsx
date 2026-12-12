import type { AdminBook } from "@shelfwise/shared";
import Link from "next/link";

import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClasses } from "@/components/ui/button-classes";
import { routes } from "@/lib/routes";

export function BookFormActions({ book }: { book?: Pick<AdminBook, "slug"> }) {
  return (
    <div className="sticky bottom-0 -mx-4 grid gap-3 border-t border-line bg-paper/95 px-4 py-4 backdrop-blur-sm sm:-mx-8 sm:px-8">
      <FormRootError />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{book ? "Save changes" : "Create book"}</SubmitButton>
        <Link href={routes.admin.books()} className={buttonClasses({ variant: "ghost" })}>
          Cancel
        </Link>
        {book && (
          <Link
            href={routes.book(book.slug)}
            className="ml-auto text-sm text-accent underline-offset-4 hover:underline pointer-coarse:py-1"
          >
            View in shop
          </Link>
        )}
      </div>
    </div>
  );
}

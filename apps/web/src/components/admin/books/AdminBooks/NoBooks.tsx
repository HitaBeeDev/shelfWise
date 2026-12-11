import Link from "next/link";

import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/lib/routes";

export function NoBooks({ filtered }: { filtered: boolean }) {
  return (
    <EmptyState
      title={filtered ? "No books match" : "No books yet"}
      description={
        filtered ? "Try another search or show all books." : "Add the first book to the shop."
      }
      action={
        filtered ? undefined : (
          <Link href={routes.admin.newBook()} className={buttonClasses({})}>
            New book
          </Link>
        )
      }
    />
  );
}

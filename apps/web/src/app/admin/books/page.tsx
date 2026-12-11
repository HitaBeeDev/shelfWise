import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminBooks } from "@/components/admin/books/AdminBooks/AdminBooks";
import { buttonClasses } from "@/components/ui/button-classes";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";

export const instant = false;
export const metadata: Metadata = { title: "Books" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Books"
        description="Every edition in the shop, including inactive ones."
        actions={
          <Link href={routes.admin.newBook()} className={buttonClasses()}>
            New book
          </Link>
        }
      />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminBooks />
      </Suspense>
    </div>
  );
}

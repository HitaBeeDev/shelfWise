import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";

import { EditBookFromParams } from "./EditBookFromParams";

export const instant = false;
// Static: reading the id here would block prefetching, and admin pages gain nothing from it.
export const metadata: Metadata = { title: "Edit book" };

export default function Page({ params }: PageProps<"/admin/books/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <EditBookFromParams params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";

import { EditCollectionFromParams } from "./EditCollectionFromParams";

export const instant = false;
// Static: reading the id here would block prefetching, and admin pages gain nothing from it.
export const metadata: Metadata = { title: "Edit collection" };

export default function Page({ params }: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <EditCollectionFromParams params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { EditBook } from "@/components/admin/books/EditBook";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
// Static: reading the id here would block prefetching, and admin pages gain nothing from it.
export const metadata: Metadata = { title: "Edit book" };

type Props = PageProps<"/admin/books/[id]">;

async function Editor({ params }: Pick<Props, "params">) {
  return <EditBook id={decodeURIComponent((await params).id)} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Editor params={params} />
    </Suspense>
  );
}

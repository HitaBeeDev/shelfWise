import type { Metadata } from "next";
import { Suspense } from "react";

import { EditCollection } from "@/components/admin/collections/EditCollection";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
// Static: reading the id here would block prefetching, and admin pages gain nothing from it.
export const metadata: Metadata = { title: "Edit collection" };

type Props = PageProps<"/admin/collections/[id]">;

async function Editor({ params }: Pick<Props, "params">) {
  return <EditCollection id={decodeURIComponent((await params).id)} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Editor params={params} />
    </Suspense>
  );
}

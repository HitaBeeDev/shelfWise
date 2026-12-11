import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CollectionForm } from "@/components/admin/collections/CollectionForm/CollectionForm";

export const instant = false;
export const metadata: Metadata = { title: "New collection" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="New collection"
        description="A shelf for the homepage: staff picks, book club or a seasonal theme."
      />
      <CollectionForm />
    </div>
  );
}

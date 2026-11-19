import type { Metadata } from "next";

import { AdminCollections } from "@/components/admin/collections/AdminCollections";

export const instant = false;
export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <AdminCollections />;
}

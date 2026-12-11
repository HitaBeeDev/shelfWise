import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BookForm } from "@/components/admin/books/BookForm/BookForm";

export const instant = false;
export const metadata: Metadata = { title: "New book" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader title="New book" description="Add one edition: one ISBN, one format." />
      <BookForm />
    </div>
  );
}

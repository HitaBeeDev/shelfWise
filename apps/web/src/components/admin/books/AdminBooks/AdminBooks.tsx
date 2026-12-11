"use client";

import { BooksTable } from "./BooksTable";
import { Toolbar } from "./Toolbar";

export function AdminBooks() {
  return (
    <div className="grid gap-6">
      <Toolbar />
      <BooksTable />
    </div>
  );
}

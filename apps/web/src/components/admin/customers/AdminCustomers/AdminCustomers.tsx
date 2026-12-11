"use client";

import { CustomersTable } from "./CustomersTable";
import { Search } from "./Search";

export function AdminCustomers() {
  return (
    <div className="grid gap-6">
      <Search />
      <CustomersTable />
    </div>
  );
}

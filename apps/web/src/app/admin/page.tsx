import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DashboardKpis } from "@/components/admin/DashboardKpis/DashboardKpis";

export const instant = false;
// Same segment as the layout, so its title template does not apply here.
export const metadata: Metadata = { title: { absolute: "Dashboard · Shelfwise Admin" } };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader title="Dashboard" description="Revenue, orders and stock at a glance." />
      <DashboardKpis />
    </div>
  );
}

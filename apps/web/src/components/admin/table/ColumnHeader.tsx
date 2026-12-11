import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ColumnHeader({
  numeric = false,
  children,
}: {
  numeric?: boolean;
  children: ReactNode;
}) {
  return (
    <th scope="col" className={cn("px-4 py-2.5 font-medium", numeric && "text-right")}>
      {children}
    </th>
  );
}

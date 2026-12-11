import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function WriterRows({ columns, children }: { columns: 1 | 2; children: ReactNode }) {
  return (
    <ul className={cn("grid border-t border-ink", columns === 2 && "lg:grid-cols-2 lg:gap-x-10")}>
      {children}
    </ul>
  );
}

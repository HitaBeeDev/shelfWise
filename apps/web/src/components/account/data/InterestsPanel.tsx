"use client";

import { InterestsForm } from "@/components/account/InterestsForm";
import { cn } from "@/lib/utils";

export function InterestsPanel({
  id,
  open,
  userId,
}: {
  id: string;
  open: boolean;
  userId: string;
}) {
  return (
    <div
      id={id}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
        open ? "grid-rows-[1fr] duration-250" : "grid-rows-[0fr] duration-200",
      )}
    >
      <div
        className={cn(
          "min-h-0 overflow-hidden transition-opacity ease-page motion-reduce:transition-none",
          open ? "opacity-100 delay-50 duration-180" : "opacity-0 duration-100",
        )}
      >
        {/* Mounted only once opened, so the genres load when wanted. */}
        {open && (
          <div className="pt-4">
            <InterestsForm userId={userId} />
          </div>
        )}
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";

import { BODY, COVER_SIZE } from "./discovery.constants";
import { DiscoveryHeadline } from "./DiscoveryHeadline";

export function DiscoveryPlaceholder() {
  return (
    <div className={BODY}>
      <DiscoveryHeadline />
      <div aria-hidden style={{ gridArea: "cover" }} className="flex">
        <span className={cn(COVER_SIZE, "bg-[#171714]/10")} />
      </div>
      <span aria-hidden style={{ gridArea: "info" }} className="grid content-start gap-2">
        <span className="h-3 w-1/3 bg-[#171714]/10" />
        <span className="h-7 w-5/6 bg-[#171714]/10" />
        <span className="h-4 w-1/2 bg-[#171714]/10" />
      </span>
    </div>
  );
}

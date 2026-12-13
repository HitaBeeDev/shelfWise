import { T } from "@/i18n/client/T";

import { DemoCredentials } from "./DemoCredentials";
import { DemoHeading } from "./DemoHeading";
import { TryDemoButton } from "./TryDemoButton";

export function DemoGuest() {
  return (
    <section aria-labelledby="demo-guest" className="grid gap-4 border-t border-ink/20 pt-5">
      <div className="grid gap-1.5">
        <DemoHeading id="demo-guest" />
        <p className="text-sm text-ink-muted">
          <T k="demoGuest.description" />
        </p>
      </div>
      <DemoCredentials />
      <TryDemoButton />
      <p className="text-center text-xs text-ink-muted">
        <T k="demoGuest.disclosure" />
      </p>
    </section>
  );
}

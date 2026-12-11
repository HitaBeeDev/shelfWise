import type { ReactNode } from "react";

export function SettingsLine({
  label,
  children,
  action,
}: {
  label: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 border-b border-line pb-4 last:border-0 last:pb-0">
      <div className="grid min-w-0 gap-0.5">
        <p className="text-sm text-ink-muted">{label}</p>
        <div className="text-[0.9375rem]">{children}</div>
      </div>
      {action && <div className="flex items-center">{action}</div>}
    </div>
  );
}

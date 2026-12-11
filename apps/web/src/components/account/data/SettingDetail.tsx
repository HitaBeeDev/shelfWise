import type { ReactNode } from "react";

export function SettingDetail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span className="text-ink">{label}:</span> {children}
    </p>
  );
}

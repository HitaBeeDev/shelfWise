import type { ReactNode } from "react";

interface LegalSectionProps {
  title: string;
  children: ReactNode;
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="grid scroll-mt-24 gap-1.5 border-t border-line pt-4">
      <h2 className="font-medium">{title}</h2>
      {children}
    </section>
  );
}

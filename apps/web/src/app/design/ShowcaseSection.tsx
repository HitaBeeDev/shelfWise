import type { ReactNode } from "react";

export function ShowcaseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line pt-8">
      <h2 className="font-serif text-2xl">{title}</h2>
      {children}
    </section>
  );
}

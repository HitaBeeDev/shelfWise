import type { ReactNode } from "react";

import { AuthBand, AuthPanel } from "@/components/auth/AuthEditorial";

/**
 * ★ Sign-in and register as one asymmetric spread: the editorial panel on the left, each
 * page's form straight on the paper on the right, no card. The panel is the layout's,
 * so going from one page to the other keeps it and only its colour and words change.
 * The two fill the space under the header on a laptop and scroll on a short window.
 */
export default function AuthSpreadLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-shell px-0 pt-0 pb-10 md:px-12 md:pt-6 xl:px-16">
      <AuthBand />
      <div className="grid md:min-h-[min(44rem,calc(100dvh-9.5rem))] md:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        <AuthPanel />
        {children}
      </div>
    </div>
  );
}

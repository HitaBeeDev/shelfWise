import type { ReactNode } from "react";

import { AuthBand } from "@/components/auth/AuthEditorial/AuthBand";
import { AuthPanel } from "@/components/auth/AuthEditorial/AuthPanel";

/**
 * The panel belongs to the layout, so moving between sign-in and register keeps it and
 * only its colour and words change.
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

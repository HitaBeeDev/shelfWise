import { type ReactNode, Suspense } from "react";

import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

interface StreamedSectionProps {
  fallback: ReactNode;
  children: ReactNode;
}

export function StreamedSection({ fallback, children }: StreamedSectionProps) {
  return (
    <SectionErrorBoundary title={<T k="error.loadShelf" />}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SectionErrorBoundary>
  );
}

import { Suspense } from "react";

import { RequestTimeNotFound } from "./RequestTimeNotFound";

/**
 * Without this, an unmatched shop URL falls through to app/global-not-found.tsx, which has
 * no language. The 404 is decided at request time inside Suspense: thrown while
 * prerendering, `notFound()` would leave an empty shell with no `<html lang>`.
 */
export default function MissingPage() {
  return (
    <Suspense fallback={null}>
      <RequestTimeNotFound />
    </Suspense>
  );
}

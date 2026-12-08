import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

/**
 * Without this, an unmatched shop URL falls through to app/global-not-found.tsx, which has
 * no language. The 404 is decided at request time inside Suspense: thrown while
 * prerendering, `notFound()` would leave an empty shell with no `<html lang>`.
 */
export default function MissingPage() {
  return (
    <Suspense fallback={null}>
      <Missing />
    </Suspense>
  );
}

async function Missing(): Promise<never> {
  await connection();
  notFound();
}

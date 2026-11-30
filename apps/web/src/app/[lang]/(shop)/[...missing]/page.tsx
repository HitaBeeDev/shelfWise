import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

/**
 * Any shop URL no route matches (/books/x/y, /de/nonsense): the shop's own 404
 * ((shop)/not-found.tsx), inside the shop layout with the right `<html lang>`. Without it
 * an unmatched URL would fall through to app/global-not-found.tsx, which has no language.
 *
 * The 404 is decided at request time inside Suspense (like a missing book on
 * book/[slug]). Thrown while prerendering the fallback for unknown paths, `notFound()`
 * would leave an empty error shell with no `<html lang>` and no content.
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

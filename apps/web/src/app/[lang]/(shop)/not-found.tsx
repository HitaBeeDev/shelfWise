import { WayBack } from "@/components/shop/WayBack";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/i18n/client";

/**
 * The shop's 404, inside the shop layout (header, footer, `<html lang>` from the URL).
 * It lives below the `[lang]` root layout on purpose: a not-found boundary beside a root
 * layout doesn't catch its pages, which leaves an empty error shell instead.
 */
export default function NotFound() {
  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-16 sm:px-6">
      <EmptyState title={<T k="notFound.title" />} description={<T k="notFound.hint" />} />
      <WayBack />
    </main>
  );
}

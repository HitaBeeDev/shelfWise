import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link, T } from "@/i18n/client";

/**
 * The shop's 404, inside the shop layout (header, footer, `<html lang>` from the URL).
 * It lives below the `[lang]` root layout on purpose: a not-found boundary beside a root
 * layout doesn't catch its pages, which leaves an empty error shell instead.
 */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20">
      <EmptyState
        title={<T k="notFound.title" />}
        description={<T k="notFound.hint" />}
        action={
          <Link href="/" className={buttonClasses({ variant: "secondary" })}>
            <T k="notFound.back" />
          </Link>
        }
      />
    </main>
  );
}

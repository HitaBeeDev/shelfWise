import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link, T } from "@/i18n/client";

/** Also shown for /de/… pages: the words and the link follow the URL's language. */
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

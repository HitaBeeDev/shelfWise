import { ExamplePrompts } from "@/components/shop/ExamplePrompts";
import { T } from "@/i18n/client/T";

export function SearchEmptyState() {
  return (
    <div className="grid justify-items-center gap-4 py-10 text-center">
      <h2 className="font-serif text-3xl">
        <T k="search.empty.title" />
      </h2>
      <p className="max-w-lg text-ink-muted">
        <T k="search.empty.body" />
      </p>
      <ExamplePrompts className="max-w-2xl" />
    </div>
  );
}

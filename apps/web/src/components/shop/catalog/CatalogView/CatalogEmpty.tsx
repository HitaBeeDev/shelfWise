import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

export function CatalogEmpty({ filtered, basePath }: { filtered: boolean; basePath: string }) {
  return (
    <div className="grid justify-items-start gap-4 border-b border-ink/20 py-12">
      <p className="text-[clamp(2rem,1.2rem+2vw,3.25rem)] leading-[0.9] tracking-[-0.04em]">
        <span className="block font-black uppercase">
          <T k="catalog.nothing1" />
        </span>
        <em className="block font-editorial text-[1.08em] font-normal italic">
          <T k="catalog.nothing2" />
          <span className="text-vermilion">.</span>
        </em>
      </p>
      <p className="max-w-md text-pretty text-ink-muted">
        <T k={filtered ? "catalog.noMatchHint" : "catalog.emptyHint"} />
      </p>
      <Link
        href={filtered ? basePath : routes.books()}
        className="group/clear inline-flex h-11 items-center gap-2 border-2 border-ink bg-lime px-4 text-[0.8125rem] font-bold tracking-[0.02em] text-[#171714] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <T k={filtered ? "catalog.clearFilters" : "catalog.browseAll"} />
        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) group-hover/clear:translate-x-1" />
      </Link>
    </div>
  );
}

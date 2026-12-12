import { ArrowLink } from "@/components/shop/home/SectionHead/ArrowLink";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

export function GalleryHeading() {
  return (
    <div data-enter="heading" className="flex shrink-0 items-center gap-3 text-sm sm:gap-4">
      <h2 id="edit-title" className="font-black tracking-[-0.01em] uppercase">
        <T k="home.edit.title" />
      </h2>
      <span aria-hidden className="font-editorial text-base whitespace-nowrap italic max-sm:hidden">
        Nº 01
      </span>
      <span aria-hidden data-rule className="h-0.5 min-w-2 flex-1 bg-ink" />
      <ArrowLink href={routes.books()} size="sm">
        <T k="home.edit.all" />
      </ArrowLink>
    </div>
  );
}

import { Link, RichT, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";

/**
 * "This is a portfolio project" near the top of a page that a real shop would back with a
 * business (contact, prices and shipping): the banner's lime DEMO tag, then one or two
 * plain sentences and a link to what is simulated.
 */
export function PortfolioNote({ k }: { k: MessageKey }) {
  return (
    <p className="border-l-2 border-ink pl-3 text-[0.9375rem] leading-relaxed text-ink">
      <span className="mr-2 bg-lime px-1.5 py-px text-xs font-bold text-ink uppercase">
        <T k="demo.tag" />
      </span>
      <RichT
        k={k}
        tags={{
          link: (
            <Link
              href={routes.demo()}
              className="underline decoration-ink/40 underline-offset-2 hover:decoration-current"
            />
          ),
        }}
      />
    </p>
  );
}

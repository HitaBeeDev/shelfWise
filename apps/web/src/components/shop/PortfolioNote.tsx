import { Link, RichT, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * "This is a portfolio project" near the top of a page that a real shop would back with a
 * business (contact, prices and shipping): the banner's lime DEMO tag, then one or two
 * plain sentences and a link to what is simulated. `quiet`: smaller and muted, on a hairline,
 * for a page where the form should lead (contact).
 */
export function PortfolioNote({ k, quiet = false }: { k: MessageKey; quiet?: boolean }) {
  return (
    <p
      className={cn(
        "leading-relaxed",
        quiet
          ? "border-l border-ink/30 pl-3 text-[0.8125rem] text-ink-muted"
          : "border-l-2 border-ink pl-3 text-[0.9375rem] text-ink",
      )}
    >
      <span
        className={cn(
          "mr-2 bg-lime px-1.5 py-px font-bold text-ink uppercase",
          quiet ? "text-[0.625rem]" : "text-xs",
        )}
      >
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

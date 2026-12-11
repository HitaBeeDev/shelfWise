import { PortfolioNote } from "@/components/shop/PortfolioNote";
import { T } from "@/i18n/client/T";

export function SupportMasthead() {
  return (
    <header data-sp-head="" className="grid gap-3">
      <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase">
        Shelfwise <span className="text-ink-muted">/</span> <T k="contact.kicker" />
      </p>
      <h1 className="text-[clamp(2.25rem,1.6rem+1.6vw,3.25rem)] leading-[0.95] tracking-[-0.035em] text-ink">
        <span className="font-black uppercase">
          <T k="contact.hereTo" />
        </span>{" "}
        <em className="pr-[0.06em] font-editorial text-[1.1em] font-normal italic">
          <T k="contact.help" />
          <span className="text-vermilion">.</span>
        </em>
      </h1>
      <p className="text-[0.9375rem] text-ink-muted">
        <T k="contact.lead" />
      </p>
      <PortfolioNote k="contact.portfolio" quiet />
    </header>
  );
}

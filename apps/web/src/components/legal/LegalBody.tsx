import { readImpressum } from "@/content/impressum";
import { LEGAL_COPY } from "@/content/legal-copy";
import { PROCESSORS } from "@/content/privacy";
import { INTL_LOCALE } from "@/i18n/config/config.constants";
import { type Locale } from "@/i18n/config/config.types";

import { LegalSection } from "./LegalSection";
import { OperatorAddress } from "./OperatorAddress";

export function LegalBody({ lang }: { lang: Locale }) {
  const c = LEGAL_COPY[lang];
  const names = new Intl.ListFormat(INTL_LOCALE[lang], { type: "conjunction" }).format(
    PROCESSORS.map((p) => p.brand),
  );
  return (
    <article
      lang={lang}
      className="mx-auto grid w-full max-w-[44rem] gap-4 px-4 py-10 text-[0.9375rem] leading-relaxed text-ink sm:px-6"
    >
      <header className="grid gap-1.5">
        <h1 className="font-serif text-[2.125rem] leading-tight tracking-tight">{c.title}</h1>
        <p className="text-ink-muted">{c.demo}</p>
      </header>

      <LegalSection title={c.notice}>
        <OperatorAddress impressum={readImpressum()} country={c.country} emailLabel={c.email} />
      </LegalSection>

      <div id="datenschutz" className="grid scroll-mt-24 gap-1 pt-2">
        <h2 className="font-serif text-2xl tracking-tight">{c.privacy}</h2>
        <p className="text-sm text-ink-muted">{c.updated}</p>
        <p>{c.controller}</p>
      </div>

      <LegalSection title={c.data}>
        <ul className="grid list-disc gap-1.5 pl-5">
          {c.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{c.required}</p>
      </LegalSection>

      <LegalSection title={c.cookies}>
        <p>{c.cookiesText}</p>
      </LegalSection>

      <LegalSection title={c.providers}>
        <p>{c.providersText.replace("{names}", names)}</p>
      </LegalSection>

      <LegalSection title={c.rights}>
        <p className="font-medium">{c.objection}</p>
        <p>{c.rightsText}</p>
      </LegalSection>
    </article>
  );
}

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { readImpressum } from "@/content/impressum";
import { PRIVACY_LAST_UPDATED, PRIVACY_LAST_UPDATED_DE, PROCESSORS } from "@/content/privacy";
import { ByLang } from "@/i18n/client";
import { INTL_LOCALE, type Locale } from "@/i18n/config";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/impressum">): Promise<Metadata> {
  const t = await getServerT(params);
  const lang = await getLang(params);
  return publicPageMetadata("/impressum", lang, {
    title: COPY[lang].title,
    description: t("impressum.description"),
  });
}

const linkClass = "underline underline-offset-4";

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-1.5 border-t border-line pt-4">
      <h2 className="font-medium">{title}</h2>
      {children}
    </section>
  );
}

/** Checked against the code and docs/PRIVACY.md; change the date when this changes. */
const COPY = {
  en: {
    title: "Legal notice & privacy",
    notice: "Information according to § 5 DDG and § 18 (1) MStV",
    country: "Germany",
    email: "Email:",
    privacy: "Privacy policy",
    updated: `Last updated: ${PRIVACY_LAST_UPDATED}`,
    demo: "Shelfwise is a portfolio project. Nothing is sold and no real payments are made. Please don't enter real personal or payment details.",
    controller: "Responsible for data processing: the person named above.",
    data: "What we process",
    items: [
      "Visits: IP address and browser details in server logs, to run and secure the site (Art. 6 (1) (f) GDPR). Deleted within 30 days.",
      "Account, demo orders and contact messages: what you enter (with Google sign-in: your name, email and Google user id), to provide these features (Art. 6 (1) (b), (f)). Deleted or anonymised when you delete your account, or on request.",
      "Optional emails and personalised suggestions: only with your consent (Art. 6 (1) (a)), which you can withdraw in Settings.",
      "Searches (not linked to you): to improve search results (Art. 6 (1) (f)). Deleted after 90 days.",
    ],
    required:
      "You can browse without creating an account. An account or a demo order needs an email address.",
    cookies: "Cookies",
    cookiesText:
      "Only necessary ones: sign-in, cart and your settings (§ 25 (2) no. 2 TDDDG). No tracking, so no cookie banner.",
    providers: "Service providers",
    providersText: (names: string) =>
      `${names} process data on our behalf. Neon and Upstash store data in the EU. Vercel, Render, Resend and Google (for "Continue with Google") are US companies or US-owned; transfers rely on the EU–US Data Privacy Framework or standard contractual clauses, which you can ask us for. Book covers are loaded through our own server.`,
    rights: "Your rights",
    rightsText:
      "You can ask for access, correction, deletion, restriction or a copy of your data (Art. 15–18, 20 GDPR) and complain to a supervisory authority (Art. 77 GDPR).",
    objection:
      "You can object at any time to processing based on legitimate interest (Art. 21 GDPR).",
  },
  de: {
    title: "Impressum & Datenschutz",
    notice: "Angaben gemäß § 5 DDG und § 18 Abs. 1 MStV",
    country: "Deutschland",
    email: "E-Mail:",
    privacy: "Datenschutzerklärung",
    updated: `Stand: ${PRIVACY_LAST_UPDATED_DE}`,
    demo: "Shelfwise ist ein Portfolio-Projekt. Es wird nichts verkauft und keine echte Zahlung abgewickelt. Bitte gib keine echten persönlichen Daten oder Zahlungsdaten ein.",
    controller: "Verantwortlich für die Datenverarbeitung: die oben genannte Person.",
    data: "Was wir verarbeiten",
    items: [
      "Besuche: IP-Adresse und Browserangaben in Server-Logs, um die Website zu betreiben und abzusichern (Art. 6 Abs. 1 lit. f DSGVO). Gelöscht innerhalb von 30 Tagen.",
      "Konto, Demo-Bestellungen und Kontaktanfragen: was du eingibst (bei Anmeldung mit Google: Name, E-Mail und Google-Nutzer-ID), um diese Funktionen bereitzustellen (Art. 6 Abs. 1 lit. b, f). Gelöscht oder anonymisiert, wenn du dein Konto löschst, oder auf Anfrage.",
      "Optionale E-Mails und persönliche Vorschläge: nur mit deiner Einwilligung (Art. 6 Abs. 1 lit. a), die du in den Einstellungen widerrufen kannst.",
      "Suchanfragen (ohne Bezug zu dir): um die Suche zu verbessern (Art. 6 Abs. 1 lit. f). Gelöscht nach 90 Tagen.",
    ],
    required:
      "Zum Stöbern brauchst du kein Konto. Für ein Konto oder eine Demo-Bestellung brauchen wir eine E-Mail-Adresse.",
    cookies: "Cookies",
    cookiesText:
      "Nur notwendige: Anmeldung, Warenkorb und deine Einstellungen (§ 25 Abs. 2 Nr. 2 TDDDG). Kein Tracking, deshalb kein Cookie-Banner.",
    providers: "Dienstleister",
    providersText: (names: string) =>
      `${names} verarbeiten Daten in unserem Auftrag. Neon und Upstash speichern Daten in der EU. Vercel, Render, Resend und Google (für „Weiter mit Google“) sind US-Unternehmen oder gehören zu solchen; Übermittlungen beruhen auf dem EU-US Data Privacy Framework oder Standardvertragsklauseln, die du bei uns anfordern kannst. Buchcover lädt unser eigener Server.`,
    rights: "Deine Rechte",
    rightsText:
      "Du kannst Auskunft, Berichtigung, Löschung, Einschränkung oder eine Kopie deiner Daten verlangen (Art. 15–18, 20 DSGVO) und dich bei einer Aufsichtsbehörde beschweren (Art. 77 DSGVO).",
    objection:
      "Du kannst einer Verarbeitung auf Grundlage berechtigten Interesses jederzeit widersprechen (Art. 21 DSGVO).",
  },
} satisfies Record<Locale, unknown>;

function LegalBody({ lang }: { lang: Locale }) {
  const c = COPY[lang];
  const impressum = readImpressum();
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

      <Section title={c.notice}>
        {impressum.ok ? (
          <address className="not-italic">
            {impressum.details.name}
            <br />
            {impressum.details.street && (
              <>
                {impressum.details.street}
                <br />
              </>
            )}
            {impressum.details.postalCity}
            <br />
            {c.country}
            <br />
            {c.email}{" "}
            <a href={`mailto:${impressum.details.email}`} className={linkClass}>
              {impressum.details.email}
            </a>
          </address>
        ) : (
          <p lang="en" className="text-ink-muted">
            Not configured: set {impressum.missing.join(", ")} in apps/web/.env.local and Vercel.
          </p>
        )}
      </Section>

      <div id="datenschutz" className="grid scroll-mt-24 gap-1 pt-2">
        <h2 className="font-serif text-2xl tracking-tight">{c.privacy}</h2>
        <p className="text-sm text-ink-muted">{c.updated}</p>
        <p>{c.controller}</p>
      </div>

      <Section title={c.data}>
        <ul className="grid list-disc gap-1.5 pl-5">
          {c.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{c.required}</p>
      </Section>

      <Section title={c.cookies}>
        <p>{c.cookiesText}</p>
      </Section>

      <Section title={c.providers}>
        <p>{c.providersText(names)}</p>
      </Section>

      <Section title={c.rights}>
        <p className="font-medium">{c.objection}</p>
        <p>{c.rightsText}</p>
      </Section>
    </article>
  );
}

/**
 * Impressum (§ 5 DDG, § 18 Abs. 1 MStV) and Datenschutzerklärung (Art. 13 GDPR) on one
 * page, the privacy part at #datenschutz (/datenschutz redirects here). The operator's
 * details come from the environment (IMPRESSUM_*). English and German.
 */
export default function ImpressumPage() {
  return <ByLang en={<LegalBody lang="en" />} de={<LegalBody lang="de" />} />;
}

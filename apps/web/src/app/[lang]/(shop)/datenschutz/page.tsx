import type { Metadata } from "next";
import type { ReactNode } from "react";

import { readImpressum } from "@/content/impressum";
import {
  PRIVACY_LAST_UPDATED,
  PRIVACY_LAST_UPDATED_DE,
  PROCESSORS,
  PROCESSORS_DE,
} from "@/content/privacy";
import { ByLang, Link } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/datenschutz">): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata("/datenschutz", await getLang(params), {
    title: "Datenschutzerklärung",
    description: t("privacyPage.description"),
  });
}

const linkClass = "text-accent underline underline-offset-4";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="font-serif text-xl">{title}</h2>
      {children}
    </section>
  );
}

/** The minimum Art. 13 GDPR asks for, in plain words, per language. */
const COPY = {
  en: {
    title: "Privacy policy",
    updated: `Last updated: ${PRIVACY_LAST_UPDATED}`,
    demo: "Shelfwise is a non-commercial portfolio project. Nothing is sold, no real payments are taken and nothing is shipped. Please use made-up details.",
    controller: "Controller",
    contactOn: ["The contact details are in the ", "."],
    data: "What we process and why",
    dataList: [
      "Visiting the site: IP address, browser details and the pages requested, in the hosting providers' server logs, to deliver the site and keep it secure (Art. 6 (1) (f) GDPR). Kept for at most 30 days.",
      "Account and demo shopping (only if you use them): name, email, addresses, demo orders, lists and reviews, to provide these features (Art. 6 (1) (b)). Kept until you delete your account in Settings.",
      "Contact form: your message and email, to answer you (Art. 6 (1) (f)). Deleted at the latest 2 years after the answer.",
      "Personalised suggestions: only if you switch them on (consent, Art. 6 (1) (a)). Switching them off withdraws the consent.",
      "Error reports: technical details of a crash, without names, emails or form contents (Art. 6 (1) (f)). Kept for at most 90 days.",
    ],
    browser: "Cookies and browser storage",
    browserText:
      "Only what the site needs to work (sign-in, cart) and settings you choose, such as dark mode (§ 25 (2) no. 2 TDDDG). No analytics, no advertising, no tracking, so no cookie banner.",
    recipients: "Service providers",
    recipientsIntro:
      "These providers process data on our behalf (Art. 28 GDPR). Where data may leave the EU, the basis is named.",
    outside: "Outside the EU: ",
    covers:
      "Book data and covers come from Open Library. Covers are loaded by our server, so your IP address is not sent to Open Library. Fonts are hosted by us.",
    rights: "Your rights",
    rightsText:
      "You can ask for access to your data, correction, deletion, restriction, a copy in a machine-readable format, and object to processing based on legitimate interest (Art. 15–18, 20, 21 GDPR). You can withdraw a consent at any time. Write to the email above. You can also complain to a data protection authority (Art. 77 GDPR).",
  },
  de: {
    title: "Datenschutzerklärung",
    updated: `Stand: ${PRIVACY_LAST_UPDATED_DE}`,
    demo: "Shelfwise ist ein nicht kommerzielles Portfolio-Projekt. Es wird nichts verkauft, es werden keine echten Zahlungen abgewickelt und nichts verschickt. Bitte nutze ausgedachte Daten.",
    controller: "Verantwortlicher",
    contactOn: ["Die Kontaktdaten stehen im ", "."],
    data: "Was wir verarbeiten und warum",
    dataList: [
      "Besuch der Website: IP-Adresse, Browserangaben und aufgerufene Seiten in den Server-Logs der Hosting-Anbieter, um die Website auszuliefern und abzusichern (Art. 6 Abs. 1 lit. f DSGVO). Höchstens 30 Tage gespeichert.",
      "Konto und Demo-Einkauf (nur wenn du sie nutzt): Name, E-Mail, Adressen, Demo-Bestellungen, Listen und Bewertungen, um diese Funktionen bereitzustellen (Art. 6 Abs. 1 lit. b). Gespeichert, bis du dein Konto in den Einstellungen löschst.",
      "Kontaktformular: deine Nachricht und E-Mail, um dir zu antworten (Art. 6 Abs. 1 lit. f). Spätestens 2 Jahre nach der Antwort gelöscht.",
      "Persönliche Vorschläge: nur wenn du sie einschaltest (Einwilligung, Art. 6 Abs. 1 lit. a). Ausschalten widerruft die Einwilligung.",
      "Fehlerberichte: technische Angaben zu einem Absturz, ohne Namen, E-Mails oder Formularinhalte (Art. 6 Abs. 1 lit. f). Höchstens 90 Tage gespeichert.",
    ],
    browser: "Cookies und Browserspeicher",
    browserText:
      "Nur was die Website zum Funktionieren braucht (Anmeldung, Warenkorb) und Einstellungen, die du wählst, etwa den dunklen Modus (§ 25 Abs. 2 Nr. 2 TDDDG). Keine Analyse, keine Werbung, kein Tracking, deshalb kein Cookie-Banner.",
    recipients: "Dienstleister",
    recipientsIntro:
      "Diese Anbieter verarbeiten Daten in unserem Auftrag (Art. 28 DSGVO). Wo Daten die EU verlassen können, ist die Grundlage genannt.",
    outside: "Außerhalb der EU: ",
    covers:
      "Buchdaten und Cover stammen von Open Library. Cover lädt unser Server, deine IP-Adresse geht also nicht an Open Library. Die Schriften hosten wir selbst.",
    rights: "Deine Rechte",
    rightsText:
      "Du kannst Auskunft über deine Daten, Berichtigung, Löschung, Einschränkung und eine Kopie in maschinenlesbarem Format verlangen und einer Verarbeitung auf Grundlage berechtigten Interesses widersprechen (Art. 15–18, 20, 21 DSGVO). Eine Einwilligung kannst du jederzeit widerrufen. Schreib an die E-Mail-Adresse oben. Du kannst dich auch bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO).",
  },
} satisfies Record<Locale, unknown>;

function PrivacyBody({ lang }: { lang: Locale }) {
  const c = COPY[lang];
  const impressum = readImpressum();
  return (
    <article lang={lang} className="mx-auto grid w-full max-w-prose gap-8 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">{c.title}</h1>
        <p className="text-sm text-ink-muted">{c.updated}</p>
        <p className="text-ink-muted">{c.demo}</p>
      </header>

      <Section title={c.controller}>
        {impressum.ok ? (
          <address className="leading-relaxed not-italic">
            {impressum.details.name}
            <br />
            {impressum.details.street}
            <br />
            {impressum.details.postalCity}
            <br />
            <a href={`mailto:${impressum.details.email}`} className={linkClass}>
              {impressum.details.email}
            </a>
          </address>
        ) : (
          <p className="text-ink-muted">
            {c.contactOn[0]}
            <Link href={routes.impressum()} className={linkClass}>
              Impressum
            </Link>
            {c.contactOn[1]}
          </p>
        )}
      </Section>

      <Section title={c.data}>
        <ul className="grid list-disc gap-2 pl-5">
          {c.dataList.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section title={c.browser}>
        <p>{c.browserText}</p>
      </Section>

      <Section title={c.recipients}>
        <p>{c.recipientsIntro}</p>
        <ul className="grid list-disc gap-2 pl-5">
          {PROCESSORS.map((p) => {
            const text = lang === "de" ? (PROCESSORS_DE[p.name] ?? p) : p;
            return (
              <li key={p.name}>
                <a href={p.policyUrl} className={linkClass} rel="noopener noreferrer">
                  {p.name}
                </a>
                : {text.purpose}.{" "}
                <span className="text-ink-muted">
                  {c.outside}
                  {text.transfer}.
                </span>
              </li>
            );
          })}
        </ul>
        <p>{c.covers}</p>
      </Section>

      <Section title={c.rights}>
        <p>{c.rightsText}</p>
      </Section>
    </article>
  );
}

/**
 * Datenschutzerklärung (Art. 13 GDPR), kept to the minimum: who is responsible, what is
 * processed and why, browser storage, service providers, rights. English and German; the
 * page's language picks one. The controller comes from the Impressum's env vars.
 */
export default function PrivacyPage() {
  return <ByLang en={<PrivacyBody lang="en" />} de={<PrivacyBody lang="de" />} />;
}

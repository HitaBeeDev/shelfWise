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

/** One numbered section under a thin rule: "01 — Controller". */
function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line pt-6">
      <h2 className="text-lg font-medium text-ink">
        <span className="text-ink-muted tabular-nums">{String(n).padStart(2, "0")} — </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

interface Processing {
  title: string;
  text: string;
}

/**
 * The claims below are checked against the code and docs/PRIVACY.md (the register behind
 * each promise). Change the page when the code changes, and the date with it.
 */
const COPY = {
  en: {
    title: "Privacy policy",
    updated: `Last updated: ${PRIVACY_LAST_UPDATED}`,
    demo: "Shelfwise is a non-commercial software engineering portfolio project. No real purchases or payments take place. Please don't enter real payment details, your home address or other personal information that isn't needed.",
    controller: "Controller",
    contactOn: ["The contact details are in the ", "."],
    processing: "Data processing",
    items: [
      {
        title: "Visiting the site",
        text: "Your IP address, browser details and the pages you request appear in the hosting providers' server logs, to deliver the site and keep it secure. Legal basis: legitimate interest (Art. 6 (1) (f) GDPR). The providers delete them automatically, at the latest after 30 days.",
      },
      {
        title: "Account",
        text: "Your name, email and password, sign-in sessions, and what you add (addresses, lists, reviews, demo orders), to provide the features you use (Art. 6 (1) (b)). Kept until you delete your account in Settings. Demo orders then stay, without your name, email or address. Sessions end 7 days after their last use.",
      },
      {
        title: "Demo checkout",
        text: "Your email, delivery address and chosen payment method, to run the simulated order (Art. 6 (1) (b)). No money is taken. Card details, if you use the test card form, go directly to Stripe. Kept with the demo order; ask us to delete it at any time.",
      },
      {
        title: "Contact form",
        text: "Your email, your name if you give it, your message and any photos you attach, to answer you (Art. 6 (1) (f); for questions about an order, (b)). Deleted when no longer needed to answer you, or earlier if you ask.",
      },
      {
        title: "Emails and suggestions you switch on",
        text: "Back-in-stock notices, new books by authors you follow and personalised suggestions, only if you switch them on (consent, Art. 6 (1) (a)). Switch them off or unfollow at any time; this withdraws the consent.",
      },
      {
        title: "Searches",
        text: "What you type in the search box, with no link to you, to improve search results (Art. 6 (1) (f)). Deleted after 90 days.",
      },
      {
        title: "Protection against abuse",
        text: "Short-lived counters based on a one-way hash of your IP address, to limit repeated requests (Art. 6 (1) (f)). Deleted after 1 minute.",
      },
      {
        title: "Error reports",
        text: "If error reporting is switched on: technical details of an error (page, browser, error message), without names, emails, cookies or form contents, sent from your browser to Sentry (Art. 6 (1) (f)). Deleted after at most 90 days.",
      },
    ] satisfies Processing[],
    storage: "Cookies and browser storage",
    storageText:
      "Only what the site needs to work and settings you choose: a sign-in cookie, a cart cookie for guests, and browser storage for things like dark mode, recent searches and recently viewed books. If you pay by card at the demo checkout, Stripe sets its own cookies to prevent fraud. Legal basis: § 25 (2) no. 2 TDDDG. No analytics, advertising or tracking, so there is no cookie banner.",
    providers: "External service providers",
    providersIntro:
      "These providers process data on our behalf (Art. 28 GDPR). Where data may be transferred outside the EU, the safeguard is named.",
    outside: "Outside the EU: ",
    sources:
      "Book data and covers come from Open Library, author portraits from Wikimedia Commons, and town names for postal codes from OpenPLZ API. Our server fetches all of them, so your IP address is not sent to these services. Fonts are part of the site.",
    rights: "Your rights",
    rightsText:
      "You can ask for access to your data, correction, deletion, restriction of processing and a copy in a machine-readable format, and you can object to processing based on legitimate interest (Art. 15–18, 20, 21 GDPR). You can withdraw a consent at any time with effect for the future. Write to the email address above. You also have the right to complain to a data protection supervisory authority (Art. 77 GDPR).",
  },
  de: {
    title: "Datenschutzerklärung",
    updated: `Stand: ${PRIVACY_LAST_UPDATED_DE}`,
    demo: "Shelfwise ist ein nicht kommerzielles Portfolio-Projekt zur Softwareentwicklung. Es finden keine echten Käufe oder Zahlungen statt. Bitte gib keine echten Zahlungsdaten, keine Wohnadresse und keine anderen unnötigen persönlichen Daten ein.",
    controller: "Verantwortlicher",
    contactOn: ["Die Kontaktdaten stehen im ", "."],
    processing: "Datenverarbeitung",
    items: [
      {
        title: "Besuch der Website",
        text: "Deine IP-Adresse, Browserangaben und die aufgerufenen Seiten stehen in den Server-Logs der Hosting-Anbieter, um die Website auszuliefern und abzusichern. Rechtsgrundlage: berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO). Die Anbieter löschen sie automatisch, spätestens nach 30 Tagen.",
      },
      {
        title: "Konto",
        text: "Dein Name, deine E-Mail und dein Passwort, Anmeldesitzungen und was du hinzufügst (Adressen, Listen, Bewertungen, Demo-Bestellungen), um die Funktionen bereitzustellen, die du nutzt (Art. 6 Abs. 1 lit. b). Gespeichert, bis du dein Konto in den Einstellungen löschst. Demo-Bestellungen bleiben dann ohne Name, E-Mail und Adresse erhalten. Sitzungen enden 7 Tage nach der letzten Nutzung.",
      },
      {
        title: "Demo-Kasse",
        text: "Deine E-Mail, Lieferadresse und gewählte Zahlungsart, um die simulierte Bestellung abzuwickeln (Art. 6 Abs. 1 lit. b). Es wird kein Geld abgebucht. Kartendaten gehen, wenn du das Testkarten-Formular nutzt, direkt an Stripe. Gespeichert mit der Demo-Bestellung; auf Wunsch löschen wir sie jederzeit.",
      },
      {
        title: "Kontaktformular",
        text: "Deine E-Mail, dein Name, wenn du ihn angibst, deine Nachricht und angehängte Fotos, um dir zu antworten (Art. 6 Abs. 1 lit. f; bei Fragen zu einer Bestellung lit. b). Gelöscht, wenn sie für die Antwort nicht mehr nötig sind, oder früher auf Wunsch.",
      },
      {
        title: "E-Mails und Vorschläge, die du einschaltest",
        text: "Hinweise, wenn ein Buch wieder da ist, neue Bücher von Autor:innen, denen du folgst, und persönliche Vorschläge, nur wenn du sie einschaltest (Einwilligung, Art. 6 Abs. 1 lit. a). Ausschalten oder Entfolgen ist jederzeit möglich und widerruft die Einwilligung.",
      },
      {
        title: "Suchanfragen",
        text: "Was du ins Suchfeld eingibst, ohne Bezug zu dir, um die Suche zu verbessern (Art. 6 Abs. 1 lit. f). Nach 90 Tagen gelöscht.",
      },
      {
        title: "Schutz vor Missbrauch",
        text: "Kurzlebige Zähler aus einem Einweg-Hash deiner IP-Adresse, um wiederholte Anfragen zu begrenzen (Art. 6 Abs. 1 lit. f). Nach 1 Minute gelöscht.",
      },
      {
        title: "Fehlerberichte",
        text: "Wenn die Fehlerberichte eingeschaltet sind: technische Angaben zu einem Fehler (Seite, Browser, Fehlermeldung), ohne Namen, E-Mails, Cookies oder Formularinhalte, von deinem Browser an Sentry gesendet (Art. 6 Abs. 1 lit. f). Spätestens nach 90 Tagen gelöscht.",
      },
    ] satisfies Processing[],
    storage: "Cookies und Browserspeicher",
    storageText:
      "Nur was die Website zum Funktionieren braucht und Einstellungen, die du wählst: ein Anmelde-Cookie, ein Warenkorb-Cookie für Gäste und Browserspeicher etwa für den dunklen Modus, letzte Suchen und zuletzt angesehene Bücher. Wenn du an der Demo-Kasse mit Karte zahlst, setzt Stripe eigene Cookies zur Betrugsvorbeugung. Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG. Keine Analyse, keine Werbung, kein Tracking, deshalb gibt es keinen Cookie-Banner.",
    providers: "Externe Dienstleister",
    providersIntro:
      "Diese Anbieter verarbeiten Daten in unserem Auftrag (Art. 28 DSGVO). Wo Daten in Länder außerhalb der EU gelangen können, ist die Garantie genannt.",
    outside: "Außerhalb der EU: ",
    sources:
      "Buchdaten und Cover stammen von Open Library, Autor:innenfotos von Wikimedia Commons und Ortsnamen zu Postleitzahlen von der OpenPLZ API. Unser Server ruft sie ab, deine IP-Adresse geht also nicht an diese Dienste. Die Schriften sind Teil der Website.",
    rights: "Deine Rechte",
    rightsText:
      "Du kannst Auskunft über deine Daten, Berichtigung, Löschung, Einschränkung der Verarbeitung und eine Kopie in maschinenlesbarem Format verlangen und einer Verarbeitung auf Grundlage berechtigten Interesses widersprechen (Art. 15–18, 20, 21 DSGVO). Eine Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen. Schreib an die E-Mail-Adresse oben. Du hast außerdem das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77 DSGVO).",
  },
} satisfies Record<Locale, unknown>;

function PrivacyBody({ lang }: { lang: Locale }) {
  const c = COPY[lang];
  const impressum = readImpressum();
  return (
    <article
      lang={lang}
      className="mx-auto grid w-full max-w-[44rem] gap-6 px-4 py-12 text-[0.9375rem] leading-relaxed text-ink sm:px-6 sm:text-base"
    >
      <header className="grid gap-2 pb-2">
        <h1 className="font-serif text-[2.125rem] leading-tight tracking-tight">{c.title}</h1>
        <p className="text-sm text-ink-muted">{c.updated}</p>
        <p className="text-ink-muted">{c.demo}</p>
      </header>

      <Section n={1} title={c.controller}>
        {impressum.ok ? (
          <address className="not-italic">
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
          <p>
            {c.contactOn[0]}
            <Link href={routes.impressum()} className={linkClass}>
              Impressum
            </Link>
            {c.contactOn[1]}
          </p>
        )}
      </Section>

      <Section n={2} title={c.processing}>
        <dl className="grid gap-4">
          {c.items.map((item) => (
            <div key={item.title} className="grid gap-1">
              <dt className="font-medium">{item.title}</dt>
              <dd className="text-ink-muted">{item.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section n={3} title={c.storage}>
        <p>{c.storageText}</p>
      </Section>

      <Section n={4} title={c.providers}>
        <p>{c.providersIntro}</p>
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
        <p>{c.sources}</p>
      </Section>

      <Section n={5} title={c.rights}>
        <p>{c.rightsText}</p>
      </Section>
    </article>
  );
}

/**
 * Datenschutzerklärung (Art. 13 GDPR): controller, processing (purpose, legal basis,
 * retention), browser storage, service providers and transfers, rights. English and
 * German; the page's language picks one. The controller comes from the Impressum's env vars.
 */
export default function PrivacyPage() {
  return <ByLang en={<PrivacyBody lang="en" />} de={<PrivacyBody lang="de" />} />;
}

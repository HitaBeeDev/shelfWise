/** Shown on the page; change it whenever the content below changes. */
export const PRIVACY_LAST_UPDATED = "4 December 2026";
export const PRIVACY_LAST_UPDATED_DE = "4. Dezember 2026";

export interface Processor {
  name: string;
  purpose: string;
  data: string;
  /** Where data may go outside the EU, and on what basis. */
  transfer: string;
  policyUrl: string;
}

/**
 * Every service that processes visitors' data for us (Art. 28 GDPR processors), as the
 * privacy policy lists them. Keep in step with the stack in CHECKLIST.md and with the
 * processor register in docs/PRIVACY.md (entities, DPAs, retention; a test checks both
 * name the same processors).
 */
export const PROCESSORS: Processor[] = [
  {
    name: "Vercel Inc.",
    purpose: "Hosting the website, including image optimisation",
    data: "IP address, browser details, requested pages (server logs)",
    transfer: "USA, under the EU–US Data Privacy Framework",
    policyUrl: "https://vercel.com/legal/privacy-policy",
  },
  {
    name: "Render Services, Inc.",
    purpose: "Hosting the shop's API (the server behind the website)",
    data: "IP address and request data in server logs; everything the API stores passes through it",
    transfer: "USA, under the EU–US Data Privacy Framework and standard contractual clauses",
    policyUrl: "https://render.com/privacy",
  },
  {
    name: "Databricks, Inc. (Neon)",
    purpose: "Database: accounts, orders, carts, reviews",
    data: "The account, order and review data described above",
    transfer:
      "Stored in an EU region; support access from the USA under standard contractual clauses",
    policyUrl: "https://neon.tech/privacy-policy",
  },
  {
    name: "Upstash, Inc.",
    purpose: "Fast storage for sign-in sessions, caching and background jobs",
    data: "Session identifiers (hashed tokens), queued email jobs",
    transfer:
      "Stored in an EU region; support access from the USA under standard contractual clauses",
    policyUrl: "https://upstash.com/trust/privacy.pdf",
  },
  {
    name: "Stripe Payments Europe, Ltd. (Ireland)",
    purpose: "Payments (test mode only on this demo)",
    data: "Payment details you enter directly with Stripe, email, billing name, IP address. We never see card numbers.",
    transfer: "USA (Stripe, Inc.), under the EU–US Data Privacy Framework",
    policyUrl: "https://stripe.com/privacy",
  },
  {
    name: "Google Ireland Limited",
    purpose: "“Continue with Google” sign-in, only if you use it",
    data: "Name, email address, Google account ID, whether Google verified the email",
    transfer: "USA (Google LLC), under the EU–US Data Privacy Framework",
    policyUrl: "https://policies.google.com/privacy",
  },
  {
    name: "Cloudinary Ltd.",
    purpose: "Storing book covers uploaded by our staff",
    data: "No visitor data: images are delivered through our own image optimisation",
    transfer: "None for visitors",
    policyUrl: "https://cloudinary.com/privacy",
  },
  {
    name: "Resend (Plus Five Five, Inc.)",
    purpose: "Sending emails: confirmations, verification and password links",
    data: "Email address, name, the content of the email",
    transfer: "USA, under the EU–US Data Privacy Framework",
    policyUrl: "https://resend.com/legal/privacy-policy",
  },
  {
    name: "Functional Software, Inc. (Sentry)",
    purpose: "Finding and fixing errors",
    data: "Technical error reports: page, browser, error message. Names, emails, cookies and form contents are removed before sending.",
    transfer: "USA, under the EU–US Data Privacy Framework",
    policyUrl: "https://sentry.io/privacy/",
  },
];

/** The German text of each processor's entry, by name (same order and facts as above). */
export const PROCESSORS_DE: Record<string, Pick<Processor, "purpose" | "data" | "transfer">> = {
  "Vercel Inc.": {
    purpose: "Hosting der Website, einschließlich Bildoptimierung",
    data: "IP-Adresse, Browserangaben, aufgerufene Seiten (Server-Logs)",
    transfer: "USA, auf Grundlage des EU-US Data Privacy Framework",
  },
  "Render Services, Inc.": {
    purpose: "Hosting der Shop-API (des Servers hinter der Website)",
    data: "IP-Adresse und Anfragedaten in Server-Logs; alles, was die API speichert, läuft darüber",
    transfer:
      "USA, auf Grundlage des EU-US Data Privacy Framework und von Standardvertragsklauseln",
  },
  "Databricks, Inc. (Neon)": {
    purpose: "Datenbank: Konten, Bestellungen, Warenkörbe, Rezensionen",
    data: "Die oben beschriebenen Konto-, Bestell- und Rezensionsdaten",
    transfer:
      "Gespeichert in einer EU-Region; Supportzugriff aus den USA auf Grundlage von Standardvertragsklauseln",
  },
  "Upstash, Inc.": {
    purpose: "Schneller Speicher für Anmeldesitzungen, Caching und Hintergrundaufgaben",
    data: "Sitzungskennungen (gehashte Tokens), eingereihte E-Mail-Aufträge",
    transfer:
      "Gespeichert in einer EU-Region; Supportzugriff aus den USA auf Grundlage von Standardvertragsklauseln",
  },
  "Stripe Payments Europe, Ltd. (Ireland)": {
    purpose: "Zahlungen (in dieser Demo nur im Testmodus)",
    data: "Zahlungsdaten, die du direkt bei Stripe eingibst, E-Mail, Rechnungsname, IP-Adresse. Kartennummern sehen wir nie.",
    transfer: "USA (Stripe, Inc.), auf Grundlage des EU-US Data Privacy Framework",
  },
  "Google Ireland Limited": {
    purpose: "Anmeldung mit „Weiter mit Google“, nur wenn du sie nutzt",
    data: "Name, E-Mail-Adresse, Google-Konto-ID, ob Google die E-Mail bestätigt hat",
    transfer: "USA (Google LLC), auf Grundlage des EU-US Data Privacy Framework",
  },
  "Cloudinary Ltd.": {
    purpose: "Speicherung der von unserem Team hochgeladenen Buchcover",
    data: "Keine Besucherdaten: Bilder werden über unsere eigene Bildoptimierung ausgeliefert",
    transfer: "Keine für Besucher:innen",
  },
  "Resend (Plus Five Five, Inc.)": {
    purpose: "Versand von E-Mails: Bestätigungen, Verifizierungs- und Passwort-Links",
    data: "E-Mail-Adresse, Name, Inhalt der E-Mail",
    transfer: "USA, auf Grundlage des EU-US Data Privacy Framework",
  },
  "Functional Software, Inc. (Sentry)": {
    purpose: "Fehler finden und beheben",
    data: "Technische Fehlerberichte: Seite, Browser, Fehlermeldung. Namen, E-Mails, Cookies und Formularinhalte werden vor dem Senden entfernt.",
    transfer: "USA, auf Grundlage des EU-US Data Privacy Framework",
  },
};

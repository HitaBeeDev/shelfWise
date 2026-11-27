import { COOKIES, GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

import { STORAGE_KEYS } from "@/lib/storage-keys";

/** Shown on the page; change it whenever the content below changes. */
export const PRIVACY_LAST_UPDATED = "24 November 2026";
export const PRIVACY_LAST_UPDATED_DE = "24. November 2026";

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

export interface StoredItem {
  name: string;
  kind: "Cookie (httpOnly)" | "localStorage" | "sessionStorage";
  purpose: string;
  lifetime: string;
  /**
   * Strictly necessary or a setting the visitor chose (§ 25 (2) TDDDG). Anything that is
   * not (analytics, ads, embeds that track) needs a consent notice first: CHECKLIST 4.6.
   */
  necessary: true | false;
}

/**
 * Everything stored in the visitor's browser. Names come from the code's own constants,
 * so this list can't drift from what the app actually writes. All of it is strictly
 * necessary or a setting the visitor chose (§ 25 (2) TDDDG): no consent banner needed.
 */
export const BROWSER_STORAGE: StoredItem[] = [
  {
    name: COOKIES.refresh,
    kind: "Cookie (httpOnly)",
    purpose: "Keeps you signed in (a rotating sign-in token, unreadable for scripts)",
    lifetime: "7 days, or until you sign out",
    necessary: true,
  },
  {
    name: COOKIES.guestCart,
    kind: "Cookie (httpOnly)",
    purpose: "Remembers your cart before you sign in",
    lifetime: `${GUEST_CART_RETENTION_DAYS} days without use`,
    necessary: true,
  },
  {
    name: STORAGE_KEYS.theme,
    kind: "localStorage",
    purpose: "Your light / dark mode choice",
    lifetime: "Until you change it or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.cart,
    kind: "localStorage",
    purpose: "Shows a guest's cart instantly on the next visit (a copy; the server cart counts)",
    lifetime: "Until you sign in or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.adminFeedSound,
    kind: "localStorage",
    purpose: "Shop staff only: whether new orders play a sound",
    lifetime: "Until you change it or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.rememberViewed,
    kind: "localStorage",
    purpose: "You switched on “Remember books I look at”",
    lifetime: "Until you switch it off or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.recentlyViewed,
    kind: "localStorage",
    purpose:
      "Only when you're not signed in and switched on “Remember books I look at”: the last 12 books you opened, for the homepage's recently viewed shelf and books like them. Sent with that request only; we don't store it. Signing in to an account that remembers moves the list there",
    lifetime: "Until you switch it off (which deletes it) or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.recentSearches,
    kind: "localStorage",
    purpose:
      "Your last 5 searches, shown when you click into the empty search box. Never sent to us; “Clear” in the search box deletes them",
    lifetime: "Until you click Clear or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.dismissed,
    kind: "localStorage",
    purpose:
      "Only when you're not signed in and click “Not interested” on a suggestion: those books, so we stop suggesting them. Sent with the homepage's request only; we don't store it",
    lifetime: "Until you click Undo or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.giftClaims("…"),
    kind: "localStorage",
    purpose:
      "Only when you mark a book on someone's shared wishlist as bought: a random code per book, so this browser (and only this one) can undo the mark",
    lifetime: "Until you undo the mark or clear your browser data",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.orderSnapshot("…"),
    kind: "sessionStorage",
    purpose: "Shows your order on the confirmation page after paying",
    lifetime: "Until you close the tab",
    necessary: true,
  },
  {
    name: STORAGE_KEYS.guestCheckout("…"),
    kind: "sessionStorage",
    purpose: "Prefills the optional “create an account” form after a guest checkout",
    lifetime: "Until you create the account or close the tab",
    necessary: true,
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

/** The German text of each browser-storage entry, in the same order as BROWSER_STORAGE. */
export const BROWSER_STORAGE_DE: Pick<StoredItem, "purpose" | "lifetime">[] = [
  {
    purpose: "Hält dich angemeldet (ein wechselndes Anmelde-Token, für Skripte nicht lesbar)",
    lifetime: "7 Tage oder bis du dich abmeldest",
  },
  {
    purpose: "Merkt sich deinen Warenkorb, bevor du dich anmeldest",
    lifetime: `${GUEST_CART_RETENTION_DAYS} Tage ohne Nutzung`,
  },
  {
    purpose: "Deine Wahl zwischen hellem und dunklem Modus",
    lifetime: "Bis du sie änderst oder deine Browserdaten löschst",
  },
  {
    purpose:
      "Zeigt den Warenkorb eines Gasts beim nächsten Besuch sofort an (eine Kopie; es zählt der Warenkorb auf dem Server)",
    lifetime: "Bis du dich anmeldest oder deine Browserdaten löschst",
  },
  {
    purpose: "Nur für das Shop-Team: ob neue Bestellungen einen Ton abspielen",
    lifetime: "Bis du es änderst oder deine Browserdaten löschst",
  },
  {
    purpose: "Du hast „Angesehene Bücher merken“ eingeschaltet",
    lifetime: "Bis du es ausschaltest oder deine Browserdaten löschst",
  },
  {
    purpose:
      "Nur wenn du nicht angemeldet bist und „Angesehene Bücher merken“ eingeschaltet hast: die letzten 12 Bücher, die du geöffnet hast, für das Regal „Zuletzt angesehen“ auf der Startseite und ähnliche Bücher. Wird nur mit dieser Anfrage gesendet; wir speichern es nicht. Meldest du dich in einem Konto an, das sich Bücher merkt, wandert die Liste dorthin",
    lifetime: "Bis du es ausschaltest (das löscht sie) oder deine Browserdaten löschst",
  },
  {
    purpose:
      "Deine letzten 5 Suchen, angezeigt, wenn du in das leere Suchfeld klickst. Wird nie an uns gesendet; „Löschen“ im Suchfeld entfernt sie",
    lifetime: "Bis du auf Löschen klickst oder deine Browserdaten löschst",
  },
  {
    purpose:
      "Nur wenn du nicht angemeldet bist und bei einem Vorschlag auf „Kein Interesse“ klickst: diese Bücher, damit wir sie nicht mehr vorschlagen. Wird nur mit der Anfrage der Startseite gesendet; wir speichern es nicht",
    lifetime: "Bis du auf Rückgängig klickst oder deine Browserdaten löschst",
  },
  {
    purpose:
      "Nur wenn du auf einer geteilten Merkliste ein Buch als gekauft markierst: ein zufälliger Code pro Buch, damit dieser Browser (und nur dieser) die Markierung zurücknehmen kann",
    lifetime: "Bis du die Markierung zurücknimmst oder deine Browserdaten löschst",
  },
  {
    purpose: "Zeigt deine Bestellung nach dem Bezahlen auf der Bestätigungsseite",
    lifetime: "Bis du den Tab schließt",
  },
  {
    purpose: "Füllt nach einem Gast-Checkout das optionale Formular „Konto erstellen“ vor",
    lifetime: "Bis du das Konto erstellst oder den Tab schließt",
  },
];

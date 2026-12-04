import { GUEST_CART_RETENTION_DAYS, SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { LegalToc } from "@/components/legal/LegalToc";
import { readImpressum } from "@/content/impressum";
import {
  BROWSER_STORAGE,
  BROWSER_STORAGE_DE,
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

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid scroll-mt-24 gap-3">
      <h2 id={id} className="scroll-mt-24 font-serif text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

interface ProcessingRow {
  what: string;
  why: string;
  basis: string;
  kept: string;
}

/** What we store, why (legal basis), and how long: one row per kind of data. */
const PROCESSING: ProcessingRow[] = [
  {
    what: "Server logs: IP address, browser, page, time",
    why: "Running the site securely, fending off attacks",
    basis: "Art. 6 (1) (f) GDPR: legitimate interest",
    kept: "As short as the hosting provider allows, at most 30 days",
  },
  {
    what: "Account: name, email, password (stored only as a one-way hash), Google ID if you linked Google",
    why: "Signing in, order history, faster checkout",
    basis: "Art. 6 (1) (b): contract",
    kept: "Until you delete your account (Settings → Delete account)",
  },
  {
    what: "Orders: email, name, shipping address, a billing address if you give a different one, delivery instructions, your DHL Postnummer if you pick up at a Packstation or Postfiliale, books, prices, gift wrap and card messages",
    why: "Delivering and invoicing your order",
    basis: "Art. 6 (1) (b): contract; (c): legal duty to keep records",
    kept: "Up to 10 years (§ 147 AO, § 257 HGB). Deleting your account removes your name, email and addresses from them",
  },
  {
    what: "Cart: the books in it, and the ones you saved for later (with when)",
    why: "Keeping your cart between visits",
    basis: "Art. 6 (1) (b): steps before a contract",
    kept: `Books you buy leave it after payment. A guest cart is deleted after ${GUEST_CART_RETENTION_DAYS} days without use; your account's cart stays until you empty it or delete your account`,
  },
  {
    what: "Back-in-stock requests: your account and the sold-out book",
    why: "Emailing you once when the book is back",
    basis:
      "Art. 6 (1) (a): consent (you click the button; signed-in accounts only, email verified)",
    kept: "Until the one email is sent, you cancel it on the book page, or you delete your account",
  },
  {
    what: "Special orders: the book you asked for (title, author, ISBN, format, your note) and our answer",
    why: "Getting a book that isn't in the shop for you, and emailing you our answer",
    basis: "Art. 6 (1) (b): steps before a contract, at your request",
    kept: "Until you remove the request (Account → Special orders) or delete your account",
  },
  {
    what: "Wishlists: your lists' names, the books on them, when you added them and your notes; for a list you share, a random link",
    why: "Keeping books for later on your account, on every device you sign in on; showing a list you share to the people you give the link (with your first name and your notes); if you turn them on for a list, emailing you when a book on it is back in stock or its price changes",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you take a book off or delete the list (Account → Wishlist) or delete your account. A shared link stops working as soon as you turn sharing off",
  },
  {
    what: "Postal code lookups: the postal code and country you type in an address",
    why: "Suggesting the town that goes with it, so parcels don't go astray. Our server asks the free OpenPLZ API (openplzapi.org) for the towns of that postal code, never with your name, street, email or IP address",
    basis: "Art. 6 (1) (f): legitimate interest (correct delivery addresses)",
    kept: "Not stored with you. Our server keeps the answer (postal code → towns, nothing about you) for up to a day",
  },
  {
    what: "Saved addresses: the ones you keep on your account (name, street, postal code, city, country, an optional label) and which is your default",
    why: "Offering them at checkout so you don't type them again",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you delete them (Account → Addresses) or your account. Checkout saves one only when you tick “Save this address”",
  },
  {
    what: "Saved payment methods: card brand, last 4 digits, expiry and the holder's name (or the last 4 of an IBAN), never a full card number or security code",
    why: "Offering them on the next payment step (demo payment provider: nothing is ever charged)",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you remove them (Account → Payment methods) or delete your account. Payment saves one only when you tick “Save for next time”",
  },
  {
    what: "Gift cards: the buyer's email, the recipient's name and email, the sender's name, the message, the delivery day, the balance and what it paid; the code itself only as a fingerprint",
    why: "Sending the card on the chosen day, and keeping its balance when it pays for orders",
    basis: "Art. 6 (1) (b): contract (the gift card you buy or spend)",
    kept: "Until the card expires (3 years after the end of the year it was bought). A card added to your account leaves it when you remove it or delete the account; the card keeps its balance",
  },
  {
    what: "Returns and support messages: what you write, the order it's about, and photos or screenshots you add",
    why: "Handling your return, refund or question, and answering you by email",
    basis:
      "Art. 6 (1) (b): contract (your order); for guests' questions, Art. 6 (1) (f): legitimate interest in answering",
    kept: "With the order (up to 10 years for tax records); support messages until the account is deleted or, for guests, 2 years after the answer",
  },
  {
    what: "Bookshelf: the books you put on it (from the shop or typed in), status, start and finish dates, pages read, your private rating, notes and tags, whether you own a copy, and your reading goals; files you import are read in your browser and only the rows are sent",
    why: "Keeping your own record of what you read, and telling you on a book's page that you already own it (from your orders here or a copy you marked). Your orders never mark a book as read",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you take a book off or delete your account. Nobody else sees it",
  },
  {
    what: "“Already bought” on a shared wishlist: which book, when, and the name you type (optional); not linked to your account",
    why: "Showing the other people with the link that a gift is taken, so nobody buys it twice. Never shown to the list's owner",
    basis:
      "Art. 6 (1) (f): legitimate interest (avoiding the same gift twice, which you ask for by marking it)",
    kept: "Until you undo the mark, or the owner takes the book off or deletes the list or account",
  },
  {
    what: "Followed authors: who you follow and since when",
    why: "Emailing you once for each new book of theirs that arrives in the shop",
    basis: "Art. 6 (1) (a): consent (you press Follow; signed-in accounts only, email verified)",
    kept: "Until you unfollow (author page or Account → Following) or delete your account",
  },
  {
    what: "Reviews: rating, text, your first name and last initial",
    why: "Showing other readers what you thought",
    basis: "Art. 6 (1) (b): contract",
    kept: "Until you delete the review or your account",
  },
  {
    what: "Personalised suggestions: what you bought, your ratings, the genres you picked, the books you opened (if you let us remember them) and the books you marked “Not interested”",
    why: "Homepage shelves picked for you (next in a series, more by your authors, books like the ones you opened, picks for you). Worked out when you open the homepage, never stored as a profile, never shared",
    basis:
      "Art. 6 (1) (a): consent. Off until you turn on “Personalised suggestions” in Settings; turning it off withdraws it at once (Art. 7 (3)), and you see the same homepage as everyone else",
    kept: "We record when you turned it on, until you turn it off. The data itself is kept as listed in the other rows (genres and hidden books until you change them or delete your account)",
  },
  {
    what: "Recently viewed: the last 12 books you opened, if you switched on “Remember books I look at” for your account",
    why: "Showing them on the homepage, with books like them, on every device you sign in on",
    basis: "Art. 6 (1) (a): consent (the switch is off until you turn it on)",
    kept: "Until you clear them or switch it off (which deletes them), or delete your account",
  },
  {
    what: "“Not interested”: the books you hid from your suggestions",
    why: "Leaving them, and books like them, out of your homepage shelves",
    basis: "Art. 6 (1) (a): consent (used only while personalised suggestions are on)",
    kept: "Until you undo it, click Show them again in Settings, or delete your account",
  },
  {
    what: "Searches: what was searched and which result was opened, not linked to your account",
    why: "Improving search results",
    basis: "Art. 6 (1) (f): legitimate interest",
    kept: `${SEARCH_LOG_RETENTION_DAYS} days`,
  },
  {
    what: "Emails we send: address and content",
    why: "Order confirmations, email verification, password resets, back-in-stock notices you asked for, answers to your special orders",
    basis: "Art. 6 (1) (b): contract",
    kept: "Sending logs at the email provider, at most 30 days",
  },
  {
    what: "Error reports: technical details, without names, emails or form contents",
    why: "Finding and fixing bugs",
    basis: "Art. 6 (1) (f): legitimate interest",
    kept: "At most 90 days",
  },
];

/** The same rows in German, in the same order. */
const PROCESSING_DE: ProcessingRow[] = [
  {
    what: "Server-Logs: IP-Adresse, Browser, Seite, Uhrzeit",
    why: "Sicherer Betrieb der Website, Abwehr von Angriffen",
    basis: "Art. 6 Abs. 1 lit. f DSGVO: berechtigtes Interesse",
    kept: "So kurz, wie es der Hosting-Anbieter erlaubt, höchstens 30 Tage",
  },
  {
    what: "Konto: Name, E-Mail, Passwort (nur als Einweg-Hash gespeichert), Google-ID, falls du Google verknüpft hast",
    why: "Anmeldung, Bestellverlauf, schnellerer Checkout",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag",
    kept: "Bis du dein Konto löschst (Einstellungen → Konto löschen)",
  },
  {
    what: "Bestellungen: E-Mail, Name, Lieferadresse, eine abweichende Rechnungsadresse, Lieferhinweise, deine DHL-Postnummer bei Abholung in einer Packstation oder Postfiliale, Bücher, Preise, Geschenkverpackung und Kartentexte",
    why: "Lieferung und Rechnungsstellung deiner Bestellung",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag; lit. c: gesetzliche Aufbewahrungspflicht",
    kept: "Bis zu 10 Jahre (§ 147 AO, § 257 HGB). Wenn du dein Konto löschst, werden Name, E-Mail und Adressen daraus entfernt",
  },
  {
    what: "Warenkorb: die Bücher darin und die für später gemerkten (mit Zeitpunkt)",
    why: "Deinen Warenkorb zwischen Besuchen behalten",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: vorvertragliche Maßnahmen",
    kept: `Gekaufte Bücher verlassen ihn nach der Zahlung. Ein Gast-Warenkorb wird nach ${GUEST_CART_RETENTION_DAYS} Tagen ohne Nutzung gelöscht; der Warenkorb deines Kontos bleibt, bis du ihn leerst oder dein Konto löschst`,
  },
  {
    what: "Wieder-da-Benachrichtigungen: dein Konto und das ausverkaufte Buch",
    why: "Dir einmal schreiben, wenn das Buch wieder da ist",
    basis:
      "Art. 6 Abs. 1 lit. a DSGVO: Einwilligung (du klickst den Button; nur angemeldete Konten mit bestätigter E-Mail)",
    kept: "Bis die eine E-Mail verschickt ist, du sie auf der Buchseite abbestellst oder dein Konto löschst",
  },
  {
    what: "Sonderbestellungen: das angefragte Buch (Titel, Autor:in, ISBN, Format, deine Notiz) und unsere Antwort",
    why: "Ein Buch, das nicht im Shop ist, für dich besorgen und dir unsere Antwort schicken",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: vorvertragliche Maßnahmen auf deine Anfrage",
    kept: "Bis du die Anfrage entfernst (Konto → Sonderbestellungen) oder dein Konto löschst",
  },
  {
    what: "Merklisten: Namen deiner Listen, die Bücher darauf, wann du sie hinzugefügt hast, und deine Notizen; für eine geteilte Liste ein zufälliger Link",
    why: "Bücher für später in deinem Konto behalten, auf jedem Gerät, auf dem du angemeldet bist; eine geteilte Liste den Menschen zeigen, denen du den Link gibst (mit deinem Vornamen und deinen Notizen); wenn du es für eine Liste einschaltest, dir schreiben, wenn ein Buch darauf wieder da ist oder sich sein Preis ändert",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (eine Funktion deines Kontos, die du nutzt)",
    kept: "Bis du ein Buch entfernst, die Liste löschst (Konto → Merkliste) oder dein Konto löschst. Ein geteilter Link funktioniert nicht mehr, sobald du das Teilen ausschaltest",
  },
  {
    what: "Postleitzahl-Abfragen: Postleitzahl und Land, die du in eine Adresse eingibst",
    why: "Den passenden Ort vorschlagen, damit Pakete nicht verloren gehen. Unser Server fragt die kostenlose OpenPLZ-API (openplzapi.org) nach den Orten dieser Postleitzahl, nie mit deinem Namen, deiner Straße, E-Mail oder IP-Adresse",
    basis: "Art. 6 Abs. 1 lit. f DSGVO: berechtigtes Interesse (korrekte Lieferadressen)",
    kept: "Nicht mit dir verknüpft gespeichert. Unser Server behält die Antwort (Postleitzahl → Orte, nichts über dich) bis zu einen Tag",
  },
  {
    what: "Gespeicherte Adressen: die in deinem Konto hinterlegten (Name, Straße, Postleitzahl, Ort, Land, eine optionale Bezeichnung) und welche deine Standardadresse ist",
    why: "Sie an der Kasse anbieten, damit du sie nicht erneut eingeben musst",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (eine Funktion deines Kontos, die du nutzt)",
    kept: "Bis du sie löschst (Konto → Adressen) oder dein Konto löschst. Der Checkout speichert eine nur, wenn du „Adresse speichern“ wählst",
  },
  {
    what: "Gespeicherte Zahlungsarten: Kartenmarke, letzte 4 Ziffern, Ablaufdatum und Name des Karteninhabers (oder die letzten 4 Stellen einer IBAN), nie eine vollständige Kartennummer oder ein Sicherheitscode",
    why: "Sie beim nächsten Zahlungsschritt anbieten (Demo-Zahlungsanbieter: es wird nie etwas belastet)",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (eine Funktion deines Kontos, die du nutzt)",
    kept: "Bis du sie entfernst (Konto → Zahlungsarten) oder dein Konto löschst. Beim Bezahlen wird eine nur gespeichert, wenn du „Fürs nächste Mal speichern“ wählst",
  },
  {
    what: "Gutscheine: E-Mail der kaufenden Person, Name und E-Mail der beschenkten Person, Name der schenkenden Person, die Nachricht, der Versandtag, das Guthaben und wofür es verwendet wurde; der Code selbst nur als Fingerabdruck",
    why: "Den Gutschein am gewählten Tag verschicken und sein Guthaben führen, wenn er Bestellungen bezahlt",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (der Gutschein, den du kaufst oder einlöst)",
    kept: "Bis der Gutschein abläuft (3 Jahre nach Ende des Kaufjahres). Ein deinem Konto hinzugefügter Gutschein verlässt es, wenn du ihn entfernst oder das Konto löschst; das Guthaben bleibt auf dem Gutschein",
  },
  {
    what: "Rücksendungen und Support-Nachrichten: was du schreibst, die betroffene Bestellung und Fotos oder Screenshots, die du anhängst",
    why: "Deine Rücksendung, Erstattung oder Frage bearbeiten und dir per E-Mail antworten",
    basis:
      "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (deine Bestellung); bei Fragen von Gästen Art. 6 Abs. 1 lit. f: berechtigtes Interesse an einer Antwort",
    kept: "Mit der Bestellung (bis zu 10 Jahre für steuerliche Unterlagen); Support-Nachrichten bis zur Löschung des Kontos oder, bei Gästen, 2 Jahre nach der Antwort",
  },
  {
    what: "Bücherregal: die Bücher darin (aus dem Shop oder selbst eingetragen), Status, Start- und Enddatum, gelesene Seiten, deine private Bewertung, Notizen und Schlagwörter, ob du ein Exemplar besitzt, und deine Leseziele; importierte Dateien werden in deinem Browser gelesen und nur die Zeilen gesendet",
    why: "Deine eigene Übersicht über das, was du liest, und der Hinweis auf einer Buchseite, dass du es schon besitzt (aus deinen Bestellungen hier oder einem markierten Exemplar). Deine Bestellungen markieren ein Buch nie als gelesen",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag (eine Funktion deines Kontos, die du nutzt)",
    kept: "Bis du ein Buch entfernst oder dein Konto löschst. Niemand sonst sieht es",
  },
  {
    what: "„Schon gekauft“ auf einer geteilten Merkliste: welches Buch, wann und der Name, den du (optional) eingibst; nicht mit deinem Konto verknüpft",
    why: "Den anderen mit dem Link zeigen, dass ein Geschenk vergeben ist, damit es niemand doppelt kauft. Wird der Besitzerin oder dem Besitzer der Liste nie angezeigt",
    basis:
      "Art. 6 Abs. 1 lit. f DSGVO: berechtigtes Interesse (doppelte Geschenke vermeiden, worum du mit der Markierung bittest)",
    kept: "Bis du die Markierung zurücknimmst oder die Besitzerin oder der Besitzer das Buch entfernt oder die Liste bzw. das Konto löscht",
  },
  {
    what: "Gefolgte Autor:innen: wem du folgst und seit wann",
    why: "Dir für jedes neue Buch von ihnen im Shop einmal schreiben",
    basis:
      "Art. 6 Abs. 1 lit. a DSGVO: Einwilligung (du klickst auf Folgen; nur angemeldete Konten mit bestätigter E-Mail)",
    kept: "Bis du entfolgst (Autor:innenseite oder Konto → Gefolgt) oder dein Konto löschst",
  },
  {
    what: "Rezensionen: Bewertung, Text, dein Vorname und der Anfangsbuchstabe deines Nachnamens",
    why: "Anderen Leser:innen zeigen, was du gedacht hast",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag",
    kept: "Bis du die Rezension oder dein Konto löschst",
  },
  {
    what: "Persönliche Vorschläge: was du gekauft hast, deine Bewertungen, die gewählten Genres, die Bücher, die du geöffnet hast (wenn du sie merken lässt), und die mit „Kein Interesse“ markierten Bücher",
    why: "Regale auf der Startseite, die zu dir passen (weiter in einer Reihe, mehr von deinen Autor:innen, Bücher wie die geöffneten, Vorschläge für dich). Wird beim Öffnen der Startseite berechnet, nie als Profil gespeichert, nie weitergegeben",
    basis:
      "Art. 6 Abs. 1 lit. a DSGVO: Einwilligung. Aus, bis du „Persönliche Vorschläge“ in den Einstellungen einschaltest; Ausschalten widerruft sie sofort (Art. 7 Abs. 3), und du siehst dieselbe Startseite wie alle anderen",
    kept: "Wir speichern, wann du es eingeschaltet hast, bis du es ausschaltest. Die Daten selbst werden wie in den anderen Zeilen beschrieben aufbewahrt (Genres und ausgeblendete Bücher, bis du sie änderst oder dein Konto löschst)",
  },
  {
    what: "Zuletzt angesehen: die letzten 12 Bücher, die du geöffnet hast, wenn du „Angesehene Bücher merken“ für dein Konto eingeschaltet hast",
    why: "Sie auf der Startseite zeigen, mit ähnlichen Büchern, auf jedem Gerät, auf dem du angemeldet bist",
    basis:
      "Art. 6 Abs. 1 lit. a DSGVO: Einwilligung (der Schalter ist aus, bis du ihn einschaltest)",
    kept: "Bis du sie löschst oder den Schalter ausschaltest (das löscht sie) oder dein Konto löschst",
  },
  {
    what: "„Kein Interesse“: die Bücher, die du aus deinen Vorschlägen ausgeblendet hast",
    why: "Sie und ähnliche Bücher aus deinen Regalen auf der Startseite heraushalten",
    basis:
      "Art. 6 Abs. 1 lit. a DSGVO: Einwilligung (nur genutzt, solange persönliche Vorschläge eingeschaltet sind)",
    kept: "Bis du es rückgängig machst, in den Einstellungen auf „Wieder anzeigen“ klickst oder dein Konto löschst",
  },
  {
    what: "Suchen: was gesucht und welches Ergebnis geöffnet wurde, nicht mit deinem Konto verknüpft",
    why: "Suchergebnisse verbessern",
    basis: "Art. 6 Abs. 1 lit. f DSGVO: berechtigtes Interesse",
    kept: `${SEARCH_LOG_RETENTION_DAYS} Tage`,
  },
  {
    what: "E-Mails, die wir senden: Adresse und Inhalt",
    why: "Bestellbestätigungen, E-Mail-Bestätigung, Passwort-Zurücksetzen, angeforderte Wieder-da-Hinweise, Antworten auf deine Sonderbestellungen",
    basis: "Art. 6 Abs. 1 lit. b DSGVO: Vertrag",
    kept: "Versandprotokolle beim E-Mail-Anbieter, höchstens 30 Tage",
  },
  {
    what: "Fehlerberichte: technische Details, ohne Namen, E-Mails oder Formularinhalte",
    why: "Fehler finden und beheben",
    basis: "Art. 6 Abs. 1 lit. f DSGVO: berechtigtes Interesse",
    kept: "Höchstens 90 Tage",
  },
];

/** The page's own words in each language; the tables come from the arrays above. */
const COPY = {
  en: {
    lead: "Privacy policy: what data Shelfwise stores, why, for how long, and who helps us process it.",
    updated: `Last updated: ${PRIVACY_LAST_UPDATED}`,
    inShort: "In short",
    short: [
      <>
        Shelfwise is a <strong>demo shop</strong> for a portfolio: payments are simulated (or Stripe
        test mode) and nothing is shipped. Please don&apos;t enter real card details.
      </>,
      "We store only what the shop needs to work. No advertising, no tracking, no analytics.",
      "We use only strictly necessary cookies, so there is no cookie banner. Everything stored in your browser is listed below.",
      "You can delete your account, and your personal data with it, at any time.",
    ],
    controller: "Who is responsible (Verantwortlicher)",
    email: "Email:",
    contactOn: ["Reach us through the ", " page."],
    contactPage: "contact",
    data: "What we store, why, and for how long",
    dataCaption: "Data we process, purpose, legal basis and retention",
    cols: ["Data", "Why", "Legal basis", "Kept for"],
    payments:
      "Payments: you enter card details directly with Stripe. We only learn whether a payment succeeded, never your card number.",
    processors: "Who processes data for us",
    processorsIntro:
      "These services work on our behalf under data processing agreements (Art. 28 GDPR). Where data leaves the EU, the legal basis is named.",
    policy: "privacy policy",
    forLabel: "For: ",
    dataLabel: "Data: ",
    outside: "Outside the EU: ",
    covers:
      "Book covers and data come from Open Library (Internet Archive). Covers are fetched by our server and delivered from our own domain, so your IP address is not sent to Open Library. Fonts are hosted by us as well, not loaded from Google.",
    browser: "What we store in your browser",
    browserIntro:
      "Only what the shop needs to work or a setting you chose (§ 25 (2) TDDDG), so we don't ask for consent. Nothing here tracks you.",
    browserCaption: "Cookies and browser storage",
    browserCols: ["Name", "Type", "Purpose", "Lifetime"],
    rights: "Your rights",
    rightsIntro: "You can ask us at any time to:",
    rightsList: [
      "tell you what data we have about you (Art. 15 GDPR)",
      "correct it (Art. 16)",
      "delete it (Art. 17); you can also delete your account yourself in Settings",
      "limit how we use it (Art. 18)",
      "give it to you in a machine-readable format (Art. 20)",
      "stop processing based on legitimate interest (objection, Art. 21)",
      "withdraw a consent at any time, with effect from then on (Art. 7 (3)); for personalised suggestions, just turn them off in Settings",
    ],
    rightsContact:
      "Write to the email address above. You can also complain to a data protection supervisory authority, for example the one in the German state where you live (Art. 77 GDPR).",
    rightsNote:
      "We don't make automated decisions about you, and you don't have to give us any data to browse the shop. An email address and a shipping address are needed to place an order.",
  },
  de: {
    lead: "Was Shelfwise speichert, warum, wie lange und wer uns bei der Verarbeitung hilft.",
    updated: `Stand: ${PRIVACY_LAST_UPDATED_DE}`,
    inShort: "Kurz gesagt",
    short: [
      <>
        Shelfwise ist ein <strong>Demo-Shop</strong> für ein Portfolio: Zahlungen sind simuliert
        (oder laufen im Stripe-Testmodus) und es wird nichts verschickt. Bitte gib keine echten
        Kartendaten ein.
      </>,
      "Wir speichern nur, was der Shop zum Funktionieren braucht. Keine Werbung, kein Tracking, keine Analyse.",
      "Wir verwenden nur technisch notwendige Cookies, deshalb gibt es keinen Cookie-Banner. Alles, was in deinem Browser gespeichert wird, steht unten.",
      "Du kannst dein Konto und damit deine personenbezogenen Daten jederzeit löschen.",
    ],
    controller: "Verantwortlicher",
    email: "E-Mail:",
    contactOn: ["Du erreichst uns über das ", "."],
    contactPage: "Kontaktformular",
    data: "Was wir speichern, warum und wie lange",
    dataCaption: "Verarbeitete Daten, Zweck, Rechtsgrundlage und Speicherdauer",
    cols: ["Daten", "Zweck", "Rechtsgrundlage", "Speicherdauer"],
    payments:
      "Zahlungen: Kartendaten gibst du direkt bei Stripe ein. Wir erfahren nur, ob eine Zahlung erfolgreich war, nie deine Kartennummer.",
    processors: "Wer Daten für uns verarbeitet",
    processorsIntro:
      "Diese Dienste arbeiten in unserem Auftrag auf Grundlage von Auftragsverarbeitungsverträgen (Art. 28 DSGVO). Wo Daten die EU verlassen, ist die Rechtsgrundlage genannt.",
    policy: "Datenschutzerklärung",
    forLabel: "Zweck: ",
    dataLabel: "Daten: ",
    outside: "Außerhalb der EU: ",
    covers:
      "Buchcover und -daten stammen von Open Library (Internet Archive). Cover werden von unserem Server abgerufen und von unserer eigenen Domain ausgeliefert, deine IP-Adresse geht also nicht an Open Library. Auch die Schriften hosten wir selbst, statt sie von Google zu laden.",
    browser: "Was wir in deinem Browser speichern",
    browserIntro:
      "Nur was der Shop zum Funktionieren braucht oder eine Einstellung, die du gewählt hast (§ 25 Abs. 2 TDDDG), deshalb fragen wir nicht nach einer Einwilligung. Nichts davon verfolgt dich.",
    browserCaption: "Cookies und Browserspeicher",
    browserCols: ["Name", "Art", "Zweck", "Dauer"],
    rights: "Deine Rechte",
    rightsIntro: "Du kannst jederzeit von uns verlangen:",
    rightsList: [
      "Auskunft darüber, welche Daten wir über dich haben (Art. 15 DSGVO)",
      "Berichtigung (Art. 16)",
      "Löschung (Art. 17); dein Konto kannst du auch selbst in den Einstellungen löschen",
      "Einschränkung der Verarbeitung (Art. 18)",
      "Herausgabe in einem maschinenlesbaren Format (Art. 20)",
      "Widerspruch gegen eine Verarbeitung auf Grundlage berechtigten Interesses (Art. 21)",
      "Widerruf einer Einwilligung jederzeit mit Wirkung für die Zukunft (Art. 7 Abs. 3); persönliche Vorschläge schaltest du einfach in den Einstellungen aus",
    ],
    rightsContact:
      "Schreib an die E-Mail-Adresse oben. Du kannst dich auch bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel der in dem Bundesland, in dem du wohnst (Art. 77 DSGVO).",
    rightsNote:
      "Wir treffen keine automatisierten Entscheidungen über dich, und zum Stöbern im Shop musst du uns keine Daten geben. Für eine Bestellung brauchen wir eine E-Mail-Adresse und eine Lieferadresse.",
  },
} satisfies Record<Locale, unknown>;

/** The whole policy in one language. */
function PrivacyBody({ lang }: { lang: Locale }) {
  const impressum = readImpressum();
  const c = COPY[lang];
  const rows = lang === "de" ? PROCESSING_DE : PROCESSING;

  return (
    // Text at a readable line length (max-w-prose); the processing table may use the full width.
    <article className="mx-auto grid w-full max-w-3xl gap-12 px-4 py-14 sm:px-6 [&_li]:max-w-prose [&_p]:max-w-prose">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Datenschutzerklärung</h1>
        <p className="text-lg text-ink-muted">{c.lead}</p>
        <p className="text-sm text-ink-muted">{c.updated}</p>
      </header>

      <LegalToc
        items={[
          { id: "in-short", title: c.inShort },
          { id: "controller", title: c.controller },
          { id: "data", title: c.data },
          { id: "processors", title: c.processors },
          { id: "browser", title: c.browser },
          { id: "rights", title: c.rights },
        ]}
      />

      <Section id="in-short" title={c.inShort}>
        <ul className="grid list-disc gap-1.5 pl-5">
          {c.short.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section id="controller" title={c.controller}>
        {impressum.ok ? (
          <address className="leading-relaxed not-italic">
            {impressum.details.name}
            <br />
            {impressum.details.street}
            <br />
            {impressum.details.postalCity}
            <br />
            {c.email}{" "}
            <a href={`mailto:${impressum.details.email}`} className={linkClass}>
              {impressum.details.email}
            </a>
          </address>
        ) : (
          <p className="text-ink-muted">
            {c.contactOn[0]}
            <Link href={routes.support()} className={linkClass}></Link>
            {c.contactOn[1]}
          </p>
        )}
      </Section>

      <Section id="data" title={c.data}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">{c.dataCaption}</caption>
            <thead>
              <tr className="border-b border-line text-ink-muted">
                {c.cols.map((col, i) => (
                  <th
                    key={col}
                    scope="col"
                    className={i < c.cols.length - 1 ? "py-2 pr-4 font-medium" : "py-2 font-medium"}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="align-top">
              {rows.map((row) => (
                <tr key={row.what} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    {row.what}
                  </th>
                  <td className="py-3 pr-4">{row.why}</td>
                  <td className="py-3 pr-4 text-ink-muted">{row.basis}</td>
                  <td className="py-3">{row.kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-ink-muted">{c.payments}</p>
      </Section>

      <Section id="processors" title={c.processors}>
        <p>{c.processorsIntro}</p>
        <ul className="grid gap-3">
          {PROCESSORS.map((p) => {
            const text = lang === "de" ? (PROCESSORS_DE[p.name] ?? p) : p;
            return (
              <li key={p.name} className="grid gap-1 rounded-md border border-line p-4 text-sm">
                <p className="font-medium text-ink">
                  {p.name}{" "}
                  <a
                    href={p.policyUrl}
                    rel="noopener"
                    className="ml-1 text-xs font-normal text-accent underline"
                  >
                    {c.policy}
                  </a>
                </p>
                <p>
                  <span className="text-ink-muted">{c.forLabel}</span>
                  {text.purpose}
                </p>
                <p>
                  <span className="text-ink-muted">{c.dataLabel}</span>
                  {text.data}
                </p>
                <p>
                  <span className="text-ink-muted">{c.outside}</span>
                  {text.transfer}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-ink-muted">{c.covers}</p>
      </Section>

      <Section id="browser" title={c.browser}>
        <p>{c.browserIntro}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">{c.browserCaption}</caption>
            <thead>
              <tr className="border-b border-line text-ink-muted">
                {c.browserCols.map((col, i) => (
                  <th
                    key={col}
                    scope="col"
                    className={
                      i < c.browserCols.length - 1 ? "py-2 pr-4 font-medium" : "py-2 font-medium"
                    }
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="align-top">
              {BROWSER_STORAGE.map((item, i) => {
                const text = lang === "de" ? (BROWSER_STORAGE_DE[i] ?? item) : item;
                return (
                  <tr key={item.name} className="border-b border-line">
                    <th scope="row" className="py-3 pr-4 font-mono text-xs font-normal">
                      {item.name}
                    </th>
                    <td className="py-3 pr-4 text-ink-muted">{item.kind}</td>
                    <td className="py-3 pr-4">{text.purpose}</td>
                    <td className="py-3">{text.lifetime}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="rights" title={c.rights}>
        <p>{c.rightsIntro}</p>
        <ul className="grid list-disc gap-1 pl-5">
          {c.rightsList.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{c.rightsContact}</p>
        <p className="text-sm text-ink-muted">{c.rightsNote}</p>
      </Section>
    </article>
  );
}

/**
 * Datenschutzerklärung (privacy policy, Art. 13 GDPR), written out in English and German;
 * the page's language picks one. The responsible person comes from the same env vars as
 * the Impressum.
 */
export default function PrivacyPage() {
  return <ByLang en={<PrivacyBody lang="en" />} de={<PrivacyBody lang="de" />} />;
}

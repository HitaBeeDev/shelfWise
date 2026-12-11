import { area } from "../../define";

export const supportSharedWishlist = area({
  // Shared wishlist
  "sharedList.meta": ["Shared wishlist", "Geteilte Merkliste"],
  "sharedList.owner": ["{name}'s wishlist", "Merkliste von {name}"],
  "sharedList.count.one": [
    "1 book · prices and stock as of now",
    "1 Buch · Preise und Bestand von jetzt",
  ],
  "sharedList.count.other": [
    "{count} books · prices and stock as of now",
    "{count} Bücher · Preise und Bestand von jetzt",
  ],
  "sharedList.empty": ["This list is empty", "Diese Liste ist leer"],
  "sharedList.emptyHint": [
    "Nothing on it yet. Check back later.",
    "Noch nichts darauf. Schau später wieder vorbei.",
  ],
  "sharedList.anyFormat": ["Any format is fine", "Jedes Format ist in Ordnung"],
  "sharedList.note": ["{name}'s note: ", "Notiz von {name}: "],
  "sharedList.error": [
    "Couldn't load this wishlist",
    "Diese Merkliste konnte nicht geladen werden",
  ],
  // Demo page
  "demoPage.meta": ["About this demo", "Über diese Demo"],
  "demoPage.description": [
    "What is real and what is simulated in the Shelfwise portfolio shop.",
    "Was im Shelfwise-Portfolio-Shop echt ist und was simuliert.",
  ],
  "demoPage.eyebrow": ["Portfolio demo", "Portfolio-Demo"],
  "demoPage.title": ["What's real, what's simulated", "Was echt ist, was simuliert"],
  "demoPage.lead": [
    "Shelfwise is a non-commercial portfolio project built like a real bookshop. You can browse, search and check out, but nothing is sold.",
    "Shelfwise ist ein nicht kommerzielles Portfolio-Projekt, gebaut wie eine echte Buchhandlung. Du kannst stöbern, suchen und bezahlen, aber verkauft wird nichts.",
  ],
  "demoPage.real": ["Real", "Echt"],
  "demoPage.real1": [
    "The catalog: real books, editions, prices and stock levels from the shop's database.",
    "Der Katalog: echte Bücher, Ausgaben, Preise und Bestände aus der Datenbank des Shops.",
  ],
  "demoPage.real2": [
    "Smart search: every result comes from the live search service and meets your hard limits.",
    "Intelligente Suche: Jedes Ergebnis kommt vom echten Suchdienst und hält deine festen Grenzen ein.",
  ],
  "demoPage.real3": [
    "Accounts, carts, wishlists and order history work as they would in a real shop.",
    "Konten, Warenkörbe, Merklisten und Bestellverlauf funktionieren wie in einem echten Shop.",
  ],
  "demoPage.simulated": ["Simulated", "Simuliert"],
  "demoPage.sim1": [
    "Payments run in Stripe test mode or a simulator. No card is ever charged.",
    "Zahlungen laufen im Stripe-Testmodus oder in einem Simulator. Keine Karte wird je belastet.",
  ],
  "demoPage.sim2": [
    "No order is ever packed or shipped, and delivery tracking is simulated.",
    "Keine Bestellung wird je gepackt oder verschickt, und die Sendungsverfolgung ist simuliert.",
  ],
  "demoPage.sim3": [
    "Emails go to a test inbox, not to real people.",
    "E-Mails gehen an ein Testpostfach, nicht an echte Menschen.",
  ],
  "demoPage.try": [
    "To try checkout, use the test card <card>4242 4242 4242 4242</card> with any future date and CVC. <link>Browse the books</link>",
    "Um den Checkout auszuprobieren, nutze die Testkarte <card>4242 4242 4242 4242</card> mit beliebigem künftigem Datum und CVC. <link>Bücher ansehen</link>",
  ],
});

import { area } from "../define";

/** Contact, tracking, gift cards, shared wishlists, prices and the demo page. */
export const support = area({
  // Contact
  "contact.title": ["Contact us", "Kontakt"],
  "contact.description": [
    "Questions about an order, a delivery, a payment or your account.",
    "Fragen zu einer Bestellung, einer Lieferung, einer Zahlung oder deinem Konto.",
  ],
  "contact.lead": [
    "Questions about your order, a book, or something else?",
    "Fragen zu deiner Bestellung, einem Buch oder etwas anderem?",
  ],
  "contact.thanks": ["Thanks, we've got your message", "Danke, deine Nachricht ist angekommen"],
  "contact.sent": [
    "Your request number is <code>{number}</code>. The answer comes by email",
    "Deine Anfragenummer ist <code>{number}</code>. Die Antwort kommt per E-Mail",
  ],
  "contact.inAccount": [
    ", and the answer also appears in your account.",
    ", und die Antwort erscheint auch in deinem Konto.",
  ],
  "contact.seeRequests": ["See your requests", "Deine Anfragen ansehen"],
  "contact.failed": [
    "Your message couldn't be sent. Please try again.",
    "Deine Nachricht konnte nicht gesendet werden. Bitte versuch es erneut.",
  ],
  "contact.returnInstead": [
    " Want your money back or a new copy? <link>Start a return instead</link>.",
    " Möchtest du dein Geld zurück oder ein neues Exemplar? <link>Starte stattdessen eine Rücksendung</link>.",
  ],
  "contact.topic": ["What is it about?", "Worum geht es?"],
  "contact.order": ["Order number (optional)", "Bestellnummer (optional)"],
  "contact.name": ["Your name (optional)", "Dein Name (optional)"],
  "contact.email": ["Email, so we can answer", "E-Mail, damit wir antworten können"],
  "contact.message": ["Your message", "Deine Nachricht"],
  "contact.files": [
    "Screenshots or photos (optional, up to 3)",
    "Screenshots oder Fotos (optional, bis zu 3)",
  ],
  "contact.imageFailed": [
    "That image couldn't be read.",
    "Dieses Bild konnte nicht gelesen werden.",
  ],
  "contact.send": ["Send message", "Nachricht senden"],
  "contact.sending": ["Sending…", "Wird gesendet…"],
  "contact.kicker": ["Support", "Hilfe"],
  "contact.hereTo": ["Here to", "Wir sind"],
  "contact.help": ["help", "für dich da"],
  "contact.writeTo": ["Write to us", "Schreib uns"],
  // Said plainly: nobody staffs the demo shop's support, so it promises no hours.
  "contact.demo": [
    "Shelfwise is a portfolio demo: requests are saved and answered from the shop's admin, not by a staffed support team, so there are no opening hours or response times.",
    "Shelfwise ist eine Portfolio-Demo: Anfragen werden gespeichert und über den Admin-Bereich des Shops beantwortet, nicht von einem Support-Team. Es gibt also keine Servicezeiten oder Antwortfristen.",
  ],
  "contact.portfolio": [
    "Shelfwise is a portfolio project, not a real shop. Messages are saved and answered from the demo admin; there is no support team behind it. <link>What's simulated</link>",
    "Shelfwise ist ein Portfolio-Projekt, kein echter Shop. Nachrichten werden gespeichert und über den Demo-Admin beantwortet; dahinter steht kein Support-Team. <link>Was simuliert ist</link>",
  ],
  "contact.attach": ["Attach photos or screenshots", "Fotos oder Screenshots anhängen"],
  "contact.filesHint": [
    "Up to 3 · JPEG, PNG or WebP · large photos are shrunk to 400 KB",
    "Bis zu 3 · JPEG, PNG oder WebP · große Fotos werden auf 400 KB verkleinert",
  ],
  "contact.removeFile": ["Remove {name}", "{name} entfernen"],

  // Tracking
  "trackingPage.title": ["Track your parcel", "Sendung verfolgen"],
  "trackingPage.notFound": [
    "We couldn't find this parcel",
    "Dieses Paket haben wir nicht gefunden",
  ],
  "selfService.heading": ["Quicker than writing", "Schneller als schreiben"],
  "selfService.where.title": ["Track an order", "Bestellung verfolgen"],
  "selfService.where.text": [
    "See its status and follow the parcel. Guests: the tracking number is in the shipping email.",
    "Sieh den Status und verfolge das Paket. Ohne Konto: Die Sendungsnummer steht in der Versand-E-Mail.",
  ],
  "selfService.return.title": ["Return a book", "Ein Buch zurückschicken"],
  "selfService.return.text": [
    "Open the order and choose “Return or report a problem”. You get a return label to print.",
    "Öffne die Bestellung und wähle „Zurücksenden oder Problem melden“. Du bekommst ein Rücksendeetikett zum Ausdrucken.",
  ],
  "selfService.order.title": ["Request a book", "Ein Buch anfragen"],
  "selfService.order.text": [
    "Tell us the title and we'll try to get it for you.",
    "Nenn uns den Titel, und wir versuchen, es für dich zu besorgen.",
  ],
  "trackingPage.progress": ["Parcel progress", "Paketverlauf"],
  "trackingPage.estimated": ["Estimated delivery {date}", "Voraussichtliche Lieferung {date}"],
  "trackingPage.demo": [
    "Demo shop: this carrier is simulated and fast-forwarded. No parcel is on its way.",
    "Demo-Shop: Dieser Paketdienst ist simuliert und läuft im Zeitraffer. Es ist kein Paket unterwegs.",
  ],
  // Gift cards
  "giftPage.title": ["Gift cards", "Gutscheine"],
  "giftPage.description": [
    "Give a Shelfwise gift card by email, on the day you choose. Check a card's balance.",
    "Verschenke einen Shelfwise-Gutschein per E-Mail, an dem Tag, den du wählst. Prüfe das Guthaben einer Karte.",
  ],
  "giftPage.lead": [
    "Let them choose the book. A gift card arrives by email on the day you pick, and works on every book in the shop: it's a way to pay, so the fixed book prices stay as they are.",
    "Lass sie das Buch selbst aussuchen. Ein Gutschein kommt an dem Tag per E-Mail, den du wählst, und gilt für jedes Buch im Shop: Er ist ein Zahlungsmittel, die gebundenen Buchpreise bleiben also, wie sie sind.",
  ],
  // The balance dialog's heading.
  "giftPage.give": ["Give a", "Schenk eine"],
  "giftPage.story": ["good story", "gute Geschichte"],
  "giftPage.haveA": ["Already have", "Schon einen"],
  "giftPage.haveB": ["a gift card", "Gutschein"],
  "giftBalance.invalid": ["Invalid code", "Ungültiger Code"],
  "giftBalance.failed": [
    "Couldn't check the balance.",
    "Das Guthaben konnte nicht geprüft werden.",
  ],
  "giftBalance.code": ["Gift card code", "Gutscheincode"],
  "giftBalance.check": ["Check balance", "Guthaben prüfen"],
  "giftBalance.left": [
    "<b>{balance}</b> of {initial} left, valid until {date}",
    "<b>{balance}</b> von {initial} übrig, gültig bis {date}",
  ],
  "giftPreview.label": ["Gift card", "Gutschein"],
  "giftPreview.headA": ["One more", "Noch ein"],
  "giftPreview.headB": ["chapter", "Kapitel"],
  "giftPreview.for": ["For {name}", "Für {name}"],
  "giftPreview.from": ["From {name}", "Von {name}"],
  "giftPreview.someone": ["someone special", "einen besonderen Menschen"],
  "giftPreview.you": ["you", "dir"],
  // The gift studio (/gift-cards).
  "giftStudio.kicker": ["The gift studio", "Das Geschenkstudio"],
  "giftStudio.checkBalance": ["Check balance", "Guthaben prüfen"],
  "giftStudio.s1Heavy": ["Make it", "Mach ihn"],
  "giftStudio.s1Italic": ["beautiful", "schön"],
  "giftStudio.s2Heavy": ["Make it", "Mach ihn"],
  "giftStudio.s2Italic": ["personal", "persönlich"],
  "giftStudio.s3Heavy": ["Choose the", "Wähl den"],
  "giftStudio.s3Italic": ["moment", "Moment"],
  "giftStudio.doneHeavy": ["It's on", "Er ist"],
  "giftStudio.doneItalic": ["its way", "unterwegs"],
  "giftStudio.stage1": ["Design", "Design"],
  "giftStudio.stage2": ["Personalize", "Persönlich"],
  "giftStudio.stage3": ["Delivery", "Versand"],
  "giftStudio.progress": ["Step {n} of 3", "Schritt {n} von 3"],
  "giftStudio.steps": ["Gift card steps", "Schritte zum Gutschein"],
  "giftStudio.next": ["Next: {step}", "Weiter: {step}"],
  "giftStudio.back": ["Back", "Zurück"],
  "giftStudio.designLegend": ["Design", "Design"],
  "giftStudio.design.classic": ["The Classic", "Klassisch"],
  "giftStudio.design.bold": ["The Bold", "Kräftig"],
  "giftStudio.design.literary": ["The Literary", "Literarisch"],
  "giftStudio.design.curious": ["The Curious", "Neugierig"],
  "giftStudio.literaryA": ["A world of", "Eine Welt voller"],
  "giftStudio.literaryB": ["stories", "Geschichten"],
  "giftStudio.curiousA": ["Stay", "Bleib"],
  "giftStudio.curiousB": ["curious", "neugierig"],
  "giftStudio.when": ["When should it arrive?", "Wann soll er ankommen?"],
  "giftStudio.now": ["Right after payment", "Direkt nach der Zahlung"],
  "giftStudio.later": ["On a day I choose", "An einem Tag meiner Wahl"],
  "giftStudio.review": ["Your gift", "Dein Geschenk"],
  "giftStudio.edit": ["Edit", "Ändern"],
  "giftStudio.to": ["To", "An"],
  "giftStudio.from": ["From", "Von"],
  "giftStudio.messageRow": ["Message", "Nachricht"],
  "giftStudio.none": ["None", "Keine"],
  "giftStudio.delivery": ["Delivery", "Versand"],
  "giftStudio.noteHint": [
    "It travels with the card in the email, word for word.",
    "Sie kommt mit der Karte in der E-Mail an, Wort für Wort.",
  ],
  "giftStudio.terms": ["About gift cards", "Über Gutscheine"],
  "giftShop.value": ["Value", "Wert"],
  "giftShop.own": ["Your own amount in euros", "Eigener Betrag in Euro"],
  "giftShop.other": ["Other €", "Anderer Betrag €"],
  "giftShop.range": [
    "{min} to {max}. Valid for 3 years after the end of this year; spend it in several orders.",
    "{min} bis {max}. Gültig bis 3 Jahre nach Ende dieses Jahres; in mehreren Bestellungen einlösbar.",
  ],
  "giftShop.recipientName": ["Recipient's name", "Name der beschenkten Person"],
  "giftShop.recipientEmail": ["Recipient's email", "E-Mail der beschenkten Person"],
  "giftShop.from": ["From (your name)", "Von (dein Name)"],
  "giftShop.yourEmail": ["Your email, for the receipt", "Deine E-Mail, für die Quittung"],
  "giftShop.message": ["Message (optional)", "Nachricht (optional)"],
  "giftShop.count": ["{count} of {max} characters", "{count} von {max} Zeichen"],
  "giftShop.cardValue": ["Gift card value", "Gutscheinwert"],
  "giftShop.total": ["To pay", "Zu zahlen"],
  "giftShop.sendOn": ["Send it on", "Versenden am"],
  "giftShop.now": [
    "The email goes out right after you pay.",
    "Die E-Mail geht direkt nach der Zahlung raus.",
  ],
  "giftShop.later": [
    "The email goes out on {date} at 9:00 (Berlin time).",
    "Die E-Mail geht am {date} um 9:00 Uhr (Berliner Zeit) raus.",
  ],
  "giftShop.continue": ["Continue to payment", "Weiter zur Zahlung"],
  "giftShop.payment": ["Payment", "Zahlung"],
  "giftShop.change": ["Change details", "Angaben ändern"],
  "giftShop.demo": [
    "Demo shop: payments are simulated, nothing is charged. A gift card is a voucher, not a discount: no VAT now, the books' 7% when it is spent.",
    "Demo-Shop: Zahlungen sind simuliert, nichts wird belastet. Ein Gutschein ist ein Wertgutschein, kein Rabatt: jetzt keine MwSt., die 7 % der Bücher beim Einlösen.",
  ],
  "giftShop.receipt": [
    "{amount}, paid with {method}. We email it to {email} on {date}.",
    "{amount}, bezahlt mit {method}. Wir schicken ihn am {date} an {email}.",
  ],
  "giftShop.codeNote": [
    "The code (shown once here, for the demo: the shop keeps only a fingerprint of it)",
    "Der Code (nur hier einmal angezeigt, für die Demo: Der Shop speichert nur einen Fingerabdruck davon)",
  ],
  "giftShop.another": ["Give another", "Noch einen verschenken"],
  "giftShop.find": ["Find a book", "Ein Buch finden"],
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
  // Prices & shipping
  "prices.meta": ["Prices & shipping", "Preise & Versand"],
  "prices.description": [
    "Why new books cost the same everywhere in Germany, why prices include 7% VAT, and what shipping costs.",
    "Warum neue Bücher in ganz Deutschland gleich viel kosten, warum die Preise 7 % MwSt. enthalten und was der Versand kostet.",
  ],
  "prices.title": ["Prices & shipping", "Preise & Versand"],
  "prices.lead": [
    "Why a book costs the same here as in any other German bookshop, and what you pay on top.",
    "Warum ein Buch hier genauso viel kostet wie in jeder anderen deutschen Buchhandlung, und was noch dazukommt.",
  ],
  "prices.portfolio": [
    "Shelfwise is a portfolio project, not a real shop. Nothing is sold, charged or shipped: the prices and rates below show how a real German bookshop would handle them. <link>What's simulated</link>",
    "Shelfwise ist ein Portfolio-Projekt, kein echter Shop. Es wird nichts verkauft, berechnet oder verschickt: Die Preise und Versandkosten unten zeigen, wie eine echte deutsche Buchhandlung damit umgehen würde. <link>Was simuliert ist</link>",
  ],
  "prices.fixed": ["Fixed book prices", "Gebundene Buchpreise"],
  "prices.fixedTerm": ["(Buchpreisbindung)", "(Buchpreisbindung)"],
  "prices.fixed1": [
    "In Germany, the publisher sets the price of every new book, and every shop must sell it at exactly that price. This is the Book Price Fixing Act (<de>Buchpreisbindungsgesetz</de>). It keeps small independent bookshops able to compete with large retailers, so a town can keep its bookshop.",
    "In Deutschland legt der Verlag den Preis jedes neuen Buches fest, und jeder Laden muss es genau zu diesem Preis verkaufen. So regelt es das <de>Buchpreisbindungsgesetz</de>. Es sorgt dafür, dass kleine unabhängige Buchhandlungen mit großen Händlern mithalten können, damit eine Stadt ihre Buchhandlung behält.",
  ],
  "prices.fixed2": [
    "That is why Shelfwise never shows sale prices, never crosses out a price, and has no discount codes for new books.",
    "Deshalb zeigt Shelfwise nie Sonderpreise, streicht nie einen Preis durch und hat keine Rabattcodes für neue Bücher.",
  ],
  "prices.fixed3": [
    "A publisher can change a book's price (for example when the paperback comes out). If that happens while a book is in your cart, we show you the old and the new price.",
    "Ein Verlag kann den Preis eines Buches ändern (zum Beispiel, wenn das Taschenbuch erscheint). Passiert das, während ein Buch in deinem Warenkorb liegt, zeigen wir dir den alten und den neuen Preis.",
  ],
  "prices.vat": ["7% VAT, already included", "7 % MwSt., schon enthalten"],
  "prices.vatTerm": ["(inkl. 7% MwSt.)", "(inkl. 7 % MwSt.)"],
  "prices.vat1": [
    "Books are taxed at the reduced VAT rate of 7% in Germany, not the usual 19%. Every price you see already includes it: what is on the price tag is what you pay for the book.",
    "Bücher werden in Deutschland mit dem ermäßigten Mehrwertsteuersatz von 7 % besteuert, nicht mit den üblichen 19 %. Jeder Preis, den du siehst, enthält sie schon: Was auf dem Preisschild steht, zahlst du für das Buch.",
  ],
  "prices.vat2": [
    "At checkout and on your invoice we show how much of the total is VAT (<de>“darin enthalten 7% MwSt.”</de>). It is part of the total, never added on top.",
    "An der Kasse und auf deiner Rechnung zeigen wir, wie viel der Summe Mehrwertsteuer ist (<de>„darin enthalten 7 % MwSt.“</de>). Sie ist Teil der Summe und kommt nie obendrauf.",
  ],
  "prices.shipping": ["Shipping", "Versand"],
  "prices.shippingTerm": ["(zzgl. Versand)", "(zzgl. Versand)"],
  "prices.shipping1": [
    "Shipping is added at checkout, and you see it before you pay. We ship to {countries}.",
    "Der Versand kommt an der Kasse dazu, und du siehst ihn, bevor du bezahlst. Wir liefern nach {countries}.",
  ],
  "prices.caption": ["Shipping options and prices", "Versandarten und Preise"],
  "prices.method": ["Method", "Versandart"],
  "prices.delivery": ["Delivery", "Lieferzeit"],
  "prices.price": ["Price", "Preis"],
  "prices.standard": ["Standard", "Standard"],
  "prices.express": ["Express", "Express"],
  "prices.freeFrom": ["{price}, free from {free}", "{price}, kostenlos ab {free}"],
  "prices.demo": [
    "<b>Demo shop:</b> payments are Stripe test mode and nothing is actually shipped.",
    "<b>Demo-Shop:</b> Zahlungen laufen im Stripe-Testmodus und es wird nichts verschickt.",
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

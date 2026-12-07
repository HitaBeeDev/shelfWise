import { area } from "../define";

/** The account pages: navigation, page titles, settings. */
export const account = area({
  // Navigation and page titles
  "accountNav.label": ["Account", "Konto"],
  "accountNav.group.shopping": ["Shopping", "Einkaufen"],
  "accountNav.group.library": ["Your library", "Deine Bibliothek"],
  "accountNav.group.settings": ["Settings", "Einstellungen"],
  "accountPage.overview": ["Overview", "Übersicht"],
  "accountPage.orders": ["My orders", "Meine Bestellungen"],
  "accountPage.wishlist": ["Wishlist", "Merkliste"],
  "accountPage.bookshelf": ["Bookshelf", "Bücherregal"],
  "accountPage.following": ["Following", "Gefolgt"],
  "accountPage.addresses": ["Addresses", "Adressen"],
  "accountPage.paymentMethods": ["Payment methods", "Zahlungsarten"],
  "accountPage.giftCards": ["Gift cards & credit", "Gutscheine & Guthaben"],
  "accountPage.data": ["Your data", "Deine Daten"],
  "accountPage.support": ["Support", "Support"],
  "accountPage.settings": ["Settings", "Einstellungen"],
  "accountPage.orderDetails": ["Order details", "Bestelldetails"],
  "accountPage.return": ["Return or report a problem", "Zurücksenden oder Problem melden"],
  "accountPage.signOut": ["Sign out", "Abmelden"],

  // The account menu in the header
  "accountMenu.kicker": ["The reader's club", "Der Leseclub"],
  "accountMenu.hi": ["Hi,", "Hallo,"],
  "accountMenu.tagline": ["Your personal reading space.", "Dein persönlicher Leseort."],
  "accountMenu.myAccount": ["My account", "Mein Konto"],
  "accountMenu.group.account": ["Account", "Konto"],

  // Overview: the Reader's Edition (CHECKLIST §4.8)
  "overview.expected": ["Expected {range}", "Erwartet {range}"],
  "overview.creditCards.one": ["On {count} gift card", "Auf {count} Gutschein"],
  "overview.creditCards.other": ["On {count} gift cards", "Auf {count} Gutscheinen"],
  "edition.kicker": ["The reader's edition", "Deine Ausgabe"],
  "edition.hello": ["Hello,", "Hallo,"],
  "edition.reader": ["reader", "du"],
  "edition.tagline": [
    "A little more curiosity. A few more pages.",
    "Ein bisschen mehr Neugier. Ein paar Seiten mehr.",
  ],
  "edition.loadError": [
    "This couldn't be loaded just now.",
    "Das konnte gerade nicht geladen werden.",
  ],
  "edition.retry": ["Try again", "Erneut versuchen"],
  "edition.nav.settings": ["Account settings", "Kontoeinstellungen"],
  "edition.nav.settingsShort": ["More", "Mehr"],
  "edition.library.label": ["Your personal library", "Deine Bibliothek"],
  "edition.library.emptyLine1": ["The next", "Das nächste"],
  "edition.library.emptyLine2": ["chapter", "Kapitel"],
  "edition.library.emptyNew": [
    "Your library is waiting to be written. Save a book with the heart and it starts here.",
    "Deine Bibliothek wartet darauf, geschrieben zu werden. Merk dir ein Buch mit dem Herz, und sie beginnt hier.",
  ],
  "edition.library.empty": [
    "Your library is waiting to be written.",
    "Deine Bibliothek wartet darauf, geschrieben zu werden.",
  ],
  "edition.library.line1": ["On your", "In deinem"],
  "edition.library.line2": ["shelf", "Regal"],
  "edition.library.explore": ["Explore books", "Bücher entdecken"],
  "edition.library.saved": ["Saved books", "Gemerkte Bücher"],
  "edition.library.shelved": ["On your bookshelf", "In deinem Bücherregal"],
  "edition.library.toWishlist": ["Wishlist", "Merkliste"],
  "edition.library.toBookshelf": ["Bookshelf", "Bücherregal"],
  "edition.library.shelfLabel": ["Your newest books", "Deine neuesten Bücher"],
  "edition.library.tagSaved": ["Saved", "Gemerkt"],
  "edition.library.tagShelf": ["On your shelf", "Im Regal"],
  "edition.library.errorTitle": ["Your library is resting.", "Deine Bibliothek ruht kurz."],
  "edition.discovery.label": ["Something to discover", "Etwas zu entdecken"],
  "edition.discovery.curated": ["From our booksellers", "Von unseren Buchhändlern"],
  "edition.discovery.personal": ["Picked for you", "Für dich ausgewählt"],
  "edition.discovery.line1": ["A little", "Ein bisschen"],
  "edition.discovery.line2": ["curiosity", "Neugier"],
  "edition.discovery.none": [
    "The booksellers' picks aren't available right now. The whole catalog is.",
    "Die Empfehlungen sind gerade nicht verfügbar. Der ganze Katalog schon.",
  ],
  "edition.discovery.controls": ["Choose a book to discover", "Ein Buch zum Entdecken wählen"],
  "edition.discovery.goto": ["Book {n}: {title}", "Buch {n}: {title}"],
  "edition.discovery.prev": ["Previous book", "Vorheriges Buch"],
  "edition.discovery.next": ["Next book", "Nächstes Buch"],
  "edition.discovery.now": [
    "Book {n} of {total}: {title} by {author}",
    "Buch {n} von {total}: {title} von {author}",
  ],
  "edition.discovery.save": ["Save", "Merken"],
  "edition.discovery.saved": ["Saved", "Gemerkt"],
  "edition.discovery.view": ["View book", "Zum Buch"],
  "edition.credit.label": ["Your credit", "Dein Guthaben"],
  "edition.credit.none": [
    "Add a gift card to spend it at checkout.",
    "Füge einen Gutschein hinzu, um ihn an der Kasse einzulösen.",
  ],
  "edition.credit.error": [
    "Your balance couldn't be loaded.",
    "Dein Guthaben konnte nicht geladen werden.",
  ],
  "edition.credit.manage": ["Manage gift cards", "Gutscheine verwalten"],
  "edition.journal.label": ["Your activity", "Deine Aktivität"],
  "edition.journal.line1": ["Your", "Deine"],
  "edition.journal.line2": ["story so far", "Geschichte bisher"],
  "edition.journal.beginning": ["Your story is just beginning", "Deine Geschichte fängt gerade an"],
  "edition.journal.saved": ["Saved", "Gemerkt"],
  "edition.journal.shelved": ["Bookshelf", "Bücherregal"],
  "edition.journal.followed": ["Following", "Gefolgt"],
  "edition.journal.ordered": ["Order", "Bestellung"],
  "edition.journal.giftCard": ["Gift card", "Gutschein"],
  "edition.journal.cardEnding": ["Card ending in {last4}", "Karte mit Endung {last4}"],
  "edition.journal.latestOrder": ["Latest order", "Letzte Bestellung"],
  "edition.journal.track": ["Track parcel", "Paket verfolgen"],
  "edition.journal.allOrders": ["All orders", "Alle Bestellungen"],
  "edition.journal.partial": [
    "Some of your activity couldn't be loaded.",
    "Ein Teil deiner Aktivität konnte nicht geladen werden.",
  ],
  "edition.journal.step1": ["Find a book you like", "Ein Buch finden, das dir gefällt"],
  "edition.journal.step1Note": [
    "Tap the heart and it joins your library.",
    "Tipp aufs Herz, und es kommt in deine Bibliothek.",
  ],
  "edition.journal.step2": ["Start your bookshelf", "Dein Bücherregal anlegen"],
  "edition.journal.step2Note": [
    "What you've read, from here or anywhere. Private to you.",
    "Was du gelesen hast, von hier oder anderswo. Nur für dich.",
  ],
  "edition.journal.step3": ["Redeem a gift card", "Einen Gutschein einlösen"],
  "edition.journal.step3Note": [
    "Its balance waits here until checkout.",
    "Sein Guthaben wartet hier bis zur Kasse.",
  ],

  // Page intros
  "accountIntro.addresses": [
    "Addresses you can pick at checkout, for shipping or billing. The default one is filled in for you.",
    "Adressen, die du an der Kasse für Lieferung oder Rechnung wählen kannst. Die Standardadresse wird automatisch eingetragen.",
  ],
  "accountIntro.bookshelf": [
    "What you want to read, are reading and have read, from here or anywhere. Private to you. Buying a book doesn't mark it read.",
    "Was du lesen willst, gerade liest und gelesen hast, von hier oder anderswo. Nur für dich sichtbar. Ein gekauftes Buch gilt nicht automatisch als gelesen.",
  ],
  "accountIntro.following": [
    "Authors you follow. We email you once for each new book of theirs that arrives in the shop; unfollow to stop.",
    "Autor:innen, denen du folgst. Für jedes neue Buch von ihnen im Shop schreiben wir dir einmal; entfolge, um das zu beenden.",
  ],
  "accountIntro.giftCards": [
    "Gift cards you added to your account, and the store credit they add up to.",
    "Gutscheine, die du deinem Konto hinzugefügt hast, und das Guthaben, das sie ergeben.",
  ],
  "accountIntro.return": [
    "Choose the books, tell us what happened, and how we should put it right. Demo shop: labels and refunds are simulated.",
    "Wähle die Bücher, erzähl uns, was passiert ist und wie wir es wiedergutmachen sollen. Demo-Shop: Etiketten und Erstattungen sind simuliert.",
  ],
  "accountIntro.paymentMethods": [
    "Cards and bank accounts you saved at checkout. We keep only what you see here: never a full card number or security code. Demo shop: nothing is ever charged.",
    "Karten und Bankkonten, die du an der Kasse gespeichert hast. Wir speichern nur, was du hier siehst: nie eine vollständige Kartennummer oder einen Sicherheitscode. Demo-Shop: Es wird nie etwas belastet.",
  ],
  "accountIntro.support": [
    "Your messages to us and our answers.",
    "Deine Nachrichten an uns und unsere Antworten.",
  ],
  "accountIntro.newMessage": ["New message", "Neue Nachricht"],
  "accountIntro.wishlist": [
    "Books you want to come back to, at today's price and stock.",
    "Bücher, zu denen du zurückkommen willst, mit heutigem Preis und Bestand.",
  ],

  // Settings
  "settings.nameSaved": ["Name saved", "Name gespeichert"],
  "settings.profile": ["Profile", "Profil"],
  "settings.confirmed": ["Confirmed", "Bestätigt"],
  "settings.notConfirmed": ["Not confirmed yet", "Noch nicht bestätigt"],
  "settings.saveName": ["Save name", "Name speichern"],
  "settings.passwordChanged": ["Password changed", "Passwort geändert"],
  "settings.passwordSet": ["Password set", "Passwort festgelegt"],
  "settings.password": ["Password", "Passwort"],
  "settings.currentPassword": ["Current password", "Aktuelles Passwort"],
  "settings.newPassword": ["New password", "Neues Passwort"],
  "settings.changePassword": ["Change password", "Passwort ändern"],
  "settings.setPassword": ["Set password", "Passwort festlegen"],
  "settings.googleConnected": ["Connected", "Verbunden"],
  "settings.googleLinked": [
    "You can sign in with Google. To disconnect, remove Shelfwise in your Google account under Security → Third-party apps.",
    "Du kannst dich mit Google anmelden. Zum Trennen entferne Shelfwise in deinem Google-Konto unter Sicherheit → Drittanbieter-Apps.",
  ],
  "settings.googleConnect": [
    "Connect Google to sign in with one click. It only works when your Shelfwise email is confirmed and is the same as your Google email.",
    "Verbinde Google, um dich mit einem Klick anzumelden. Das geht nur, wenn deine Shelfwise-E-Mail bestätigt ist und mit deiner Google-E-Mail übereinstimmt.",
  ],
  "settings.connectGoogle": ["Connect Google", "Google verbinden"],
  "settings.confirmFirst": [
    "Confirm your email first, then connect Google.",
    "Bestätige zuerst deine E-Mail, dann verbinde Google.",
  ],
  "settings.deleteInfo": [
    "Your account, sign-in details and saved cart are deleted. Orders stay for our accounts (we have to keep invoices), but your name, email and address are removed from them.",
    "Dein Konto, deine Anmeldedaten und dein gespeicherter Warenkorb werden gelöscht. Bestellungen bleiben für unsere Buchhaltung (Rechnungen müssen wir aufbewahren), aber dein Name, deine E-Mail und Adresse werden daraus entfernt.",
  ],
  "settings.deleteButton": ["Delete my account", "Mein Konto löschen"],
  "settings.deleteTitle": ["Delete your account?", "Dein Konto löschen?"],
  "settings.deleteUndo": ["This can't be undone.", "Das lässt sich nicht rückgängig machen."],
  "settings.deleted": ["Your account was deleted", "Dein Konto wurde gelöscht"],
  "settings.deletedThanks": ["Thanks for reading with us.", "Danke, dass du mit uns gelesen hast."],
  "settings.deleteForm": ["Confirm account deletion", "Kontolöschung bestätigen"],
  "settings.typeDelete": ['Type "DELETE" to confirm', "Tippe „DELETE“ zur Bestätigung"],
  "settings.keep": ["Keep my account", "Konto behalten"],
  "settings.deleteForever": ["Delete forever", "Endgültig löschen"],
  "settings.loading": ["Loading your settings…", "Deine Einstellungen werden geladen…"],
  "settings.error": [
    "Couldn't load your settings",
    "Deine Einstellungen konnten nicht geladen werden",
  ],
  "settings.profileHint": ["How we address you.", "Wie wir dich ansprechen."],
  "settings.personalization": ["Personalised suggestions", "Persönliche Vorschläge"],
  "settings.personalizationHint": [
    "Off unless you turn it on. You can change your mind any time.",
    "Aus, bis du es einschaltest. Du kannst es dir jederzeit anders überlegen.",
  ],
  "settings.interests": ["Your interests", "Deine Interessen"],
  "settings.interestsHint": [
    "Genres you like to read. They shape the “Picked for you” shelf on the homepage.",
    "Genres, die du gern liest. Sie bestimmen das Regal „Für dich ausgesucht“ auf der Startseite.",
  ],
  "settings.viewed": ["Books you look at", "Angesehene Bücher"],
  "settings.viewedHint": [
    "Saved to your account, so they follow you to every device. Turning it off deletes them.",
    "In deinem Konto gespeichert, damit sie dir auf jedes Gerät folgen. Ausschalten löscht sie.",
  ],
  "settings.viewedNote": [
    "When on, the homepage shows the last {max} books you opened and more like them.",
    "Wenn eingeschaltet, zeigt die Startseite die letzten {max} Bücher, die du geöffnet hast, und ähnliche.",
  ],
  "settings.hidden": ["Hidden suggestions", "Ausgeblendete Vorschläge"],
  "settings.hiddenHint": [
    "Books you marked “Not interested” on the homepage. We leave them, and every edition of them, out.",
    "Bücher, die du auf der Startseite mit „Kein Interesse“ markiert hast. Wir lassen sie und jede ihrer Ausgaben weg.",
  ],
  "settings.googleOnly": [
    "You sign in with Google. Add a password to sign in with email too.",
    "Du meldest dich mit Google an. Lege ein Passwort fest, um dich auch per E-Mail anzumelden.",
  ],
  "settings.delete": ["Delete account", "Konto löschen"],
  "settings.appearance": ["Appearance", "Darstellung"],
  "settings.appearanceHint": [
    "Light, dark, or as your device is set. Saved in this browser.",
    "Hell, dunkel oder wie dein Gerät eingestellt ist. In diesem Browser gespeichert.",
  ],
  "settings.dataHint": [
    "Suggestions, the books you look at, your interests and hidden books.",
    "Vorschläge, angesehene Bücher, deine Interessen und ausgeblendete Bücher.",
  ],
  "settings.dataLink": [
    "See what we keep and switch it off",
    "Sieh, was wir speichern, und schalte es aus",
  ],

  // Your data (CHECKLIST §4.8)
  "data.intro": [
    "What we keep about you, in plain words: why we keep it, and how to switch it off or delete it.",
    "Was wir über dich speichern, in einfachen Worten: warum, und wie du es ausschaltest oder löschst.",
  ],
  "data.optional": ["Up to you", "Deine Entscheidung"],
  "data.optionalHint": [
    "Only to make the shop more yours. Off or empty, everything still works.",
    "Nur, damit der Shop besser zu dir passt. Aus oder leer funktioniert trotzdem alles.",
  ],
  "data.whatWeKeep": ["What we keep", "Was wir speichern"],
  "data.why": ["Why", "Warum"],
  "data.personalization.stored": [
    "Whether you said yes, and since when.",
    "Ob du zugestimmt hast, und seit wann.",
  ],
  "data.personalization.why": [
    "With it on, the homepage picks books from what you bought, rated and looked at and from your interests. Off, everyone sees the same shelves.",
    "Eingeschaltet wählt die Startseite Bücher nach deinen Käufen, Bewertungen, angesehenen Büchern und Interessen aus. Ausgeschaltet sehen alle dieselben Regale.",
  ],
  "data.viewed.stored": [
    "The last {max} books you opened, on your account. Off deletes them.",
    "Die letzten {max} Bücher, die du geöffnet hast, in deinem Konto. Ausschalten löscht sie.",
  ],
  "data.viewed.why": [
    "For “Recently viewed” and books like them, on every device you sign in on.",
    "Für „Zuletzt angesehen“ und ähnliche Bücher, auf jedem Gerät, auf dem du angemeldet bist.",
  ],
  "data.interests.stored": [
    "The genres you picked below. Nothing we guess.",
    "Die Genres, die du unten ausgewählt hast. Nichts, was wir raten.",
  ],
  "data.interests.why": [
    "They fill the “Picked for you” shelf. Pick none to leave it out.",
    "Sie füllen das Regal „Für dich ausgesucht“. Wähle keine, um es wegzulassen.",
  ],
  "data.hidden.stored": [
    "The books you marked “Not interested”.",
    "Die Bücher, die du mit „Kein Interesse“ markiert hast.",
  ],
  "data.hidden.why": [
    "So we don't suggest them, or any edition of them, again.",
    "Damit wir sie und ihre anderen Ausgaben nicht wieder vorschlagen.",
  ],
  "data.deleteHistory": ["Delete my history", "Meinen Verlauf löschen"],
  "data.deleteHistoryInfo": [
    "Deletes the books you looked at and your “Not interested” marks, on your account and in this browser. Your switches, interests, orders and lists stay.",
    "Löscht die angesehenen Bücher und deine „Kein Interesse“-Markierungen, im Konto und in diesem Browser. Deine Schalter, Interessen, Bestellungen und Listen bleiben.",
  ],
  "data.deleteTitle": ["Delete your history?", "Deinen Verlauf löschen?"],
  "data.keep": ["Keep it", "Behalten"],
  "data.deleted": ["Your history is deleted", "Dein Verlauf ist gelöscht"],
  "data.deleteFailed": [
    "Couldn't delete your history",
    "Dein Verlauf konnte nicht gelöscht werden",
  ],
  "data.needed": [
    "Needed for your account and orders",
    "Nötig für dein Konto und deine Bestellungen",
  ],
  "data.neededHint": [
    "No switch here: without these there's no account or order. You can see and change them on their pages.",
    "Hier gibt es keinen Schalter: Ohne diese Daten gibt es kein Konto und keine Bestellung. Du kannst sie auf ihren Seiten ansehen und ändern.",
  ],
  "data.account.title": ["Your account", "Dein Konto"],
  "data.account.stored": [
    "Your name, email, your password as a scrambled hash we can't read back, and your Google ID if you connected Google.",
    "Dein Name, deine E-Mail, dein Passwort als verschlüsselter Hash, den wir nicht zurücklesen können, und deine Google-ID, falls du Google verbunden hast.",
  ],
  "data.account.why": [
    "To sign you in and email you about your orders.",
    "Um dich anzumelden und dir zu deinen Bestellungen zu schreiben.",
  ],
  "data.orders.title": ["Orders and invoices", "Bestellungen und Rechnungen"],
  "data.orders.stored": [
    "The books, prices, addresses and payment status of each order.",
    "Bücher, Preise, Adressen und Zahlungsstatus jeder Bestellung.",
  ],
  "data.orders.why": [
    "To deliver, handle returns, and keep invoices as the law requires. Deleting your account removes your name, email and address from them.",
    "Für Lieferung und Rücksendungen, und weil wir Rechnungen aufbewahren müssen. Wenn du dein Konto löschst, werden Name, E-Mail und Adresse daraus entfernt.",
  ],
  "data.saved.title": [
    "Saved addresses and payment methods",
    "Gespeicherte Adressen und Zahlungsarten",
  ],
  "data.saved.stored": [
    "Only the ones you chose to save. Card numbers stay with the payment provider; we never see them.",
    "Nur die, die du speichern wolltest. Kartennummern bleiben beim Zahlungsanbieter; wir sehen sie nie.",
  ],
  "data.saved.why": ["For a faster checkout.", "Für einen schnelleren Bezahlvorgang."],
  "data.reading.title": ["Wishlist, bookshelf and follows", "Merkliste, Bücherregal und Gefolgtes"],
  "data.reading.stored": [
    "The books and authors you saved, with your notes.",
    "Die Bücher und Autor:innen, die du gespeichert hast, mit deinen Notizen.",
  ],
  "data.reading.why": [
    "Because you asked us to keep them. Private, unless you share a wishlist.",
    "Weil du sie behalten wolltest. Privat, außer du teilst eine Merkliste.",
  ],
  "data.more": [
    "Who processes data for us, and your rights:",
    "Wer Daten für uns verarbeitet, und deine Rechte:",
  ],
  "data.policy": ["privacy policy", "Datenschutzerklärung"],

  // Addresses
  "addresses.error": [
    "Couldn't load your addresses",
    "Deine Adressen konnten nicht geladen werden",
  ],
  "addresses.empty": ["No saved addresses yet", "Noch keine gespeicherten Adressen"],
  "addresses.emptyHint": [
    "Save one here, or tick “Save this address” at checkout. Then it's one click next time.",
    "Speichere hier eine oder wähle an der Kasse „Adresse speichern“. Beim nächsten Mal ist es dann nur ein Klick.",
  ],
  "addresses.add": ["Add an address", "Adresse hinzufügen"],
  "addresses.edit": ["Edit address", "Adresse bearbeiten"],
  "addresses.address": ["Address", "Adresse"],
  "addresses.default": ["Default", "Standard"],
  "addresses.makeDefault": ["Make default", "Als Standard festlegen"],
  "addresses.defaultFailed": [
    "Couldn't change your default",
    "Standardadresse konnte nicht geändert werden",
  ],
  "addresses.deleteFailed": ["Couldn't delete it", "Konnte nicht gelöscht werden"],
  "addresses.new": ["New address", "Neue Adresse"],
  "addresses.full": [
    "That's the most you can save ({max}). Delete one to add another.",
    "Mehr kannst du nicht speichern ({max}). Lösche eine, um eine weitere hinzuzufügen.",
  ],
  "addresses.count": ["{count} of {max}", "{count} von {max}"],
  "addresses.label": ["Label (optional)", "Bezeichnung (optional)"],
  "addresses.labelHint": ["Like “Home” or “Office”.", "Zum Beispiel „Zuhause“ oder „Büro“."],
  "addresses.makeMyDefault": [
    "Make this my default address",
    "Als meine Standardadresse festlegen",
  ],
  "addresses.save": ["Save address", "Adresse speichern"],

  // Following
  "following.unfollowFailed": ["Couldn't unfollow this author", "Entfolgen hat nicht geklappt"],
  "following.error": [
    "Couldn't load the authors you follow",
    "Die Autor:innen, denen du folgst, konnten nicht geladen werden",
  ],
  "following.empty": ["You don't follow any authors yet", "Du folgst noch keinen Autor:innen"],
  "following.emptyHint": [
    "Press Follow on an author's page to get an email when a new book of theirs arrives.",
    "Klick auf einer Autor:innenseite auf „Folgen“, um eine E-Mail zu bekommen, wenn ein neues Buch erscheint.",
  ],
  "following.browse": ["Browse books", "Bücher ansehen"],
  "following.count.one": ["1 author", "1 Autor:in"],
  "following.count.other": ["{count} authors", "{count} Autor:innen"],
  "following.books.one": ["1 book in the shop", "1 Buch im Shop"],
  "following.books.other": ["{count} books in the shop", "{count} Bücher im Shop"],
  "following.since": [" · following since {date}", " · gefolgt seit {date}"],
  "following.unfollow": ["Unfollow", "Entfolgen"],
  "following.unfollowName": ["Unfollow {name}", "{name} entfolgen"],

  // Gift card wallet
  "giftStatus.ACTIVE": ["Active", "Aktiv"],
  "giftStatus.SCHEDULED": ["Not yet active", "Noch nicht aktiv"],
  "giftStatus.USED_UP": ["Used up", "Aufgebraucht"],
  "giftStatus.EXPIRED": ["Expired", "Abgelaufen"],
  "wallet.added": ["Gift card added to your account", "Gutschein zu deinem Konto hinzugefügt"],
  "wallet.addFailed": ["Couldn't add the card.", "Der Gutschein konnte nicht hinzugefügt werden."],
  "wallet.invalid": ["Invalid code", "Ungültiger Code"],
  "wallet.error": [
    "Couldn't load your gift cards",
    "Deine Gutscheine konnten nicht geladen werden",
  ],
  "wallet.credit": ["Store credit", "Guthaben"],
  "wallet.creditHint": [
    "Tick “Use my store credit” at checkout. Credit pays the books and the shipping; it's a payment, so book prices stay fixed.",
    "Wähle an der Kasse „Mein Guthaben verwenden“. Guthaben bezahlt Bücher und Versand; es ist eine Zahlung, die Buchpreise bleiben also gebunden.",
  ],
  "wallet.add": ["Add a gift card", "Gutschein hinzufügen"],
  "wallet.addButton": ["Add", "Hinzufügen"],
  "wallet.card": ["Gift card •••• {last4}", "Gutschein •••• {last4}"],
  "wallet.left": [
    "{balance} of {initial} left · valid until {date}",
    "{balance} von {initial} übrig · gültig bis {date}",
  ],
  "wallet.none": [
    "No gift cards in your account yet. <link>Give one</link>.",
    "Noch keine Gutscheine in deinem Konto. <link>Verschenke einen</link>.",
  ],

  // Hidden suggestions
  "hidden.none": ["You haven't hidden any suggestions.", "Du hast keine Vorschläge ausgeblendet."],
  "hidden.one": ["1 book is marked “Not interested”.", "1 Buch ist mit „Kein Interesse“ markiert."],
  "hidden.other": [
    "{count} books are marked “Not interested”.",
    "{count} Bücher sind mit „Kein Interesse“ markiert.",
  ],
  "hidden.back": ["Suggestions are back", "Die Vorschläge sind zurück"],
  "hidden.show": ["Show them again", "Wieder anzeigen"],
  // Interests
  "interests.error": ["Couldn't load genres", "Genres konnten nicht geladen werden"],
  "interests.label": ["Your interests", "Deine Interessen"],
  "interests.all": ["All {genre}", "Alles aus {genre}"],
  "interests.none": [
    "Nothing picked: we go by what you buy and rate.",
    "Nichts gewählt: Wir richten uns nach dem, was du kaufst und bewertest.",
  ],
  "interests.count": ["{count} of {max} picked.", "{count} von {max} gewählt."],
  "interests.save": ["Save interests", "Interessen speichern"],
  "interests.undo": ["Undo changes", "Änderungen verwerfen"],
  "interests.saved": ["Interests saved", "Interessen gespeichert"],
  "interests.loading": ["Loading genres…", "Genres werden geladen…"],

  // Invoice
  "invoice.failed": [
    "The invoice couldn't be downloaded.",
    "Die Rechnung konnte nicht heruntergeladen werden.",
  ],
  "invoice.download": ["Download invoice (PDF)", "Rechnung herunterladen (PDF)"],

  // Order actions
  "orderActions.cancelled": ["Order cancelled", "Bestellung storniert"],
  "orderActions.nothingCharged": ["Nothing was charged.", "Es wurde nichts belastet."],
  "orderActions.cancelFailed": [
    "Couldn't cancel the order",
    "Die Bestellung konnte nicht storniert werden",
  ],
  "orderActions.added": ["Added to your cart", "In deinen Warenkorb gelegt"],
  "orderActions.nothingAdded": ["Nothing could be added", "Es konnte nichts hinzugefügt werden"],
  "orderActions.addFailed": [
    "Couldn't add the books",
    "Die Bücher konnten nicht hinzugefügt werden",
  ],
  "orderActions.heading": ["What you can do", "Was du tun kannst"],
  "orderActions.buyAgain": ["Buy again", "Erneut kaufen"],
  "orderActions.changeAddress": ["Change address", "Adresse ändern"],
  "orderActions.cancel": ["Cancel order", "Bestellung stornieren"],
  "orderActions.return": ["Return or report a problem", "Zurücksenden oder Problem melden"],
  "orderActions.contact": [
    "Contact support about this order",
    "Support zu dieser Bestellung kontaktieren",
  ],
  "orderActions.cancelTitle": ["Cancel this order?", "Diese Bestellung stornieren?"],
  "orderActions.cancelBody": [
    "Every book on it is cancelled. You haven't been charged, and nothing will be.",
    "Alle Bücher darin werden storniert. Dir wurde nichts berechnet, und es wird auch nichts berechnet.",
  ],
  "orderActions.keep": ["Keep the order", "Bestellung behalten"],
  "orderActions.deliveryUpdated": ["Delivery details updated", "Lieferdetails aktualisiert"],
  "orderActions.changeDelivery": ["Change delivery details", "Lieferdetails ändern"],
  "orderActions.replacesPoint": [
    "A new address replaces the DHL pickup point: the parcel comes to your door.",
    "Eine neue Adresse ersetzt die DHL-Abholstelle: Das Paket kommt an deine Tür.",
  ],
  "orderActions.note": ["Note for the driver (optional)", "Hinweis für den Zusteller (optional)"],
  "orderActions.shipping": ["Shipping", "Versand"],
  "orderActions.standard": ["Standard", "Standard"],
  "orderActions.express": ["Express", "Express"],
  "orderActions.lineCancelled": ["“{title}” cancelled", "„{title}“ storniert"],
  "orderActions.totalUpdated": ["The total was updated.", "Die Summe wurde aktualisiert."],
  "orderActions.lineFailed": [
    "Couldn't cancel this book",
    "Dieses Buch konnte nicht storniert werden",
  ],
  "orderActions.cancelLine": ["Cancel this book", "Dieses Buch stornieren"],
  "orderActions.cancelLineTitle": ["Cancel “{title}”?", "„{title}“ stornieren?"],
  "orderActions.cancelLineBody": [
    "It leaves the order and the total goes down; the other books stay.",
    "Es wird aus der Bestellung entfernt und die Summe sinkt; die anderen Bücher bleiben.",
  ],
  "orderActions.keepIt": ["Keep it", "Behalten"],

  // Order detail
  "orderDetail.loading": ["Loading your order…", "Deine Bestellung wird geladen…"],
  "orderDetail.notFound": [
    "We couldn't find this order",
    "Diese Bestellung haben wir nicht gefunden",
  ],
  "orderDetail.notFoundHint": [
    "Check the order number, or find it in your list of orders.",
    "Prüfe die Bestellnummer oder such sie in deiner Bestellliste.",
  ],
  "orderDetail.error": ["Couldn't load this order", "Diese Bestellung konnte nicht geladen werden"],
  "orderDetail.back": ["← My orders", "← Meine Bestellungen"],
  "orderDetail.orderedOn": ["Ordered on {date}", "Bestellt am {date}"],
  "orderDetail.completePayment": ["Complete payment", "Zahlung abschließen"],
  "orderDetail.books": ["Books", "Bücher"],
  "orderDetail.cancelledBooks": ["Cancelled books", "Stornierte Bücher"],
  "orderDetail.cancelledOn": ["cancelled {date}", "storniert am {date}"],
  "orderDetail.discount": ["Shipping discount", "Versandrabatt"],
  "orderDetail.giftCards": ["Paid with gift cards", "Mit Gutscheinen bezahlt"],
  "orderDetail.paidWith": ["Paid with {method}", "Bezahlt mit {method}"],
  "orderDetail.pickUp": ["Pick up at a DHL {point}", "Abholung in einer DHL {point}"],
  "orderDetail.shippingTo": ["Shipping to", "Lieferung an"],
  "orderDetail.note": ["Note for the driver", "Hinweis für den Zusteller"],
  "orderDetail.billing": ["Billing address", "Rechnungsadresse"],
  "orderDetail.status": ["Status", "Status"],
  // Order list
  "orderList.loading": ["Loading your orders…", "Deine Bestellungen werden geladen…"],
  "orderList.error": [
    "Couldn't load your orders",
    "Deine Bestellungen konnten nicht geladen werden",
  ],
  "orderList.noMatch": ["No orders match", "Keine passenden Bestellungen"],
  "orderList.noMatchHint": [
    "Try another title or order number, or clear the filters.",
    "Probier einen anderen Titel oder eine andere Bestellnummer, oder setz die Filter zurück.",
  ],
  "orderList.clear": ["Clear filters", "Filter zurücksetzen"],
  "orderList.empty": ["No orders yet", "Noch keine Bestellungen"],
  "orderList.emptyHint": [
    "When you buy a book, it shows up here with its delivery status.",
    "Wenn du ein Buch kaufst, erscheint es hier mit seinem Lieferstatus.",
  ],
  "orderList.find": ["Find a book", "Ein Buch finden"],
  "orderList.books.one": ["1 book", "1 Buch"],
  "orderList.books.other": ["{count} books", "{count} Bücher"],
  "orderList.filter": ["Filter my orders", "Meine Bestellungen filtern"],
  "orderList.search": ["Search", "Suche"],
  "orderList.searchPlaceholder": ["Book title or order number", "Buchtitel oder Bestellnummer"],
  "orderList.status": ["Status", "Status"],
  "orderList.any": ["Any", "Alle"],
  "orderList.from": ["From", "Von"],
  "orderList.to": ["To", "Bis"],

  // Returns on an order
  "returns.title": ["Returns", "Rücksendungen"],
  "returns.refund": [" · refund {amount}", " · Erstattung {amount}"],
  "returns.replacement": [" · replacement", " · Ersatz"],
  "returns.labelHint": [
    "Print the label, pack the books with it, and hand the parcel in at any DHL point within 14 days. Postage is on us.",
    "Druck das Etikett aus, pack die Bücher damit ein und gib das Paket innerhalb von 14 Tagen bei einer DHL-Stelle ab. Das Porto übernehmen wir.",
  ],
  "returns.download": ["Download return label (PDF)", "Rücksendeetikett herunterladen (PDF)"],

  // Timeline
  "timeline.label": ["Order status", "Bestellstatus"],
  "timeline.current": [" (current step)", " (aktueller Schritt)"],
  "timeline.notYet": [" (not yet)", " (noch nicht)"],
  "timeline.tracking": ["Tracking number", "Sendungsnummer"],
  "timeline.refunded": [
    "The full amount went back to your payment method.",
    "Der volle Betrag ging an deine Zahlungsart zurück.",
  ],
  "timeline.expired": [
    "It wasn't paid in time, so nothing was charged.",
    "Sie wurde nicht rechtzeitig bezahlt, deshalb wurde nichts berechnet.",
  ],

  // Payment methods
  "methods.removed": ["Payment method removed", "Zahlungsart entfernt"],
  "methods.removeFailed": ["Couldn't remove it", "Konnte nicht entfernt werden"],
  "methods.error": [
    "Couldn't load your payment methods",
    "Deine Zahlungsarten konnten nicht geladen werden",
  ],
  "methods.empty": ["No saved payment methods", "Keine gespeicherten Zahlungsarten"],
  "methods.emptyHint": [
    "Tick “Save this card for next time” when you pay, and it shows up here.",
    "Wähle beim Bezahlen „Diese Karte fürs nächste Mal speichern“, dann erscheint sie hier.",
  ],
  "methods.expired": ["Expired", "Abgelaufen"],
  "methods.expires": [" · expires {date}", " · gültig bis {date}"],
  "methods.sepa": [" · SEPA mandate on file", " · SEPA-Mandat hinterlegt"],

  // Personalization settings
  "personalSettings.body": [
    "When on, the homepage shows shelves picked for you: the next book in series you bought from, more by your authors, books like the ones you opened, and picks from your purchases, ratings, interests and the books you marked “Not interested”. When off, you see the same homepage as everyone else, and none of that is used.",
    "Wenn eingeschaltet, zeigt die Startseite Regale für dich: das nächste Buch aus Reihen, aus denen du gekauft hast, mehr von deinen Autor:innen, Bücher wie die, die du geöffnet hast, und Vorschläge aus deinen Käufen, Bewertungen, Interessen und den Büchern, die du mit „Kein Interesse“ markiert hast. Wenn ausgeschaltet, siehst du dieselbe Startseite wie alle anderen, und nichts davon wird verwendet.",
  ],
  "personalSettings.onSince": ["On since {date}.", "Eingeschaltet seit {date}."],
  "personalSettings.off": ["Off.", "Ausgeschaltet."],
  "personalSettings.data": ["How we use your data", "Wie wir deine Daten nutzen"],

  // Return form
  "returnForm.error": ["Couldn't load the order", "Die Bestellung konnte nicht geladen werden"],
  "returnForm.photoFailed": [
    "That photo couldn't be read.",
    "Dieses Foto konnte nicht gelesen werden.",
  ],
  "returnForm.pickBook": ["Pick at least one book.", "Wähle mindestens ein Buch."],
  "returnForm.accepted": ["Return {number} accepted", "Rücksendung {number} angenommen"],
  "returnForm.labelOnPage": [
    "Your return label is on the order page.",
    "Dein Rücksendeetikett findest du auf der Bestellseite.",
  ],
  "returnForm.nothingBack": [
    "Nothing needs to go back; we'll be in touch.",
    "Es muss nichts zurückgeschickt werden; wir melden uns.",
  ],
  "returnForm.failed": [
    "The return couldn't be sent. Please try again.",
    "Die Rücksendung konnte nicht gesendet werden. Bitte versuch es erneut.",
  ],
  "returnForm.which": ["Which books?", "Welche Bücher?"],
  "returnForm.bought": ["{format} · bought {count}", "{format} · {count} gekauft"],
  "returnForm.howMany": ["How many of {title}", "Wie viele von {title}"],
  "returnForm.what": ["What happened?", "Was ist passiert?"],
  "returnForm.terms": [
    "You can withdraw within {withdrawal} days of delivery without giving a reason; problems with a book can be reported within {defect} days.",
    "Du kannst innerhalb von {withdrawal} Tagen nach der Lieferung ohne Angabe von Gründen widerrufen; Probleme mit einem Buch kannst du innerhalb von {defect} Tagen melden.",
  ],
  "returnForm.noShipBack": [
    " Nothing needs to be sent back for this one.",
    " Hier muss nichts zurückgeschickt werden.",
  ],
  "returnForm.more": ["Tell us more", "Erzähl uns mehr"],
  "returnForm.optional": ["(optional)", "(optional)"],
  "returnForm.photos": ["Photos", "Fotos"],
  "returnForm.photosHint": ["(optional, up to {max})", "(optional, bis zu {max})"],
  "returnForm.photo": ["Photo {n}", "Foto {n}"],
  "returnForm.removePhoto": ["Remove photo {n}", "Foto {n} entfernen"],
  "returnForm.like": ["What would you like?", "Was möchtest du?"],
  "returnForm.refund": ["My money back", "Mein Geld zurück"],
  "returnForm.replacement": ["A replacement copy", "Ein Ersatzexemplar"],
  "returnForm.send": ["Send request", "Anfrage senden"],
  "returnForm.back": ["Back to the order", "Zurück zur Bestellung"],

  // Shipments
  "shipments.parcels": ["Shipped in {count} parcels", "In {count} Paketen versendet"],
  "shipments.one": ["Shipment", "Sendung"],
  "shipments.parcel": ["Parcel {n} · ", "Paket {n} · "],
  "shipments.delivered": ["Delivered {date}", "Zugestellt am {date}"],
  "shipments.estimated": ["Estimated delivery {date}", "Voraussichtliche Lieferung {date}"],
  "shipments.history": ["Tracking history", "Sendungsverlauf"],
  "shipments.demo": [
    "Demo shop: the carrier is simulated and runs fast, so a parcel arrives within the hour.",
    "Demo-Shop: Der Paketdienst ist simuliert und läuft schnell, ein Paket kommt also innerhalb einer Stunde an.",
  ],

  // Support history
  "supportStatus.OPEN": ["Waiting for us", "Wartet auf uns"],
  "supportStatus.ANSWERED": ["Answered", "Beantwortet"],
  "supportStatus.CLOSED": ["Closed", "Geschlossen"],
  "supportHistory.error": [
    "Couldn't load your requests",
    "Deine Anfragen konnten nicht geladen werden",
  ],
  "supportHistory.empty": ["No messages yet", "Noch keine Nachrichten"],
  "supportHistory.emptyHint": [
    "Questions you send us show up here, with our answers.",
    "Fragen, die du uns schickst, erscheinen hier mit unseren Antworten.",
  ],
  "supportHistory.contact": ["Contact us", "Kontakt"],

  // Wishlist items
  "wishItem.added": ["Added {date}", "Hinzugefügt am {date}"],
  "wishItem.which": ["Which edition of {title}", "Welche Ausgabe von {title}"],
  "wishItem.this": ["This edition only", "Nur diese Ausgabe"],
  "wishItem.any": ["Any format", "Jedes Format"],
  "wishItem.showing": [
    "Showing the best format now. Also: {others}",
    "Gerade das beste Format. Auch: {others}",
  ],
  "wishItem.soldOut": [" (sold out)", " (ausverkauft)"],
  "wishItem.noteFor": ["Note for {title}", "Notiz zu {title}"],
  "wishItem.addNote": ["Add a note", "Notiz hinzufügen"],
  "wishItem.moveLabel": [
    "Move {title} to another list",
    "{title} auf eine andere Liste verschieben",
  ],
  "wishItem.moveTo": ["Move to…", "Verschieben nach…"],
  "wishItem.remove": ["Remove {title} from {list}", "{title} von {list} entfernen"],

  // Wishlist lists
  "wishList.copied": ["Link copied", "Link kopiert"],
  "wishList.copyFailed": ["Couldn't copy the link", "Der Link konnte nicht kopiert werden"],
  "wishList.name": ["List name", "Listenname"],
  "wishList.rename": ["Rename", "Umbenennen"],
  "wishList.addAll": ["Add all to cart · {total}", "Alle in den Warenkorb · {total}"],
  "wishList.addInStock": [
    "Add {count} in stock to cart · {total}",
    "{count} vorrätige in den Warenkorb · {total}",
  ],
  "wishList.notify": [
    "Email me when a book here is back in stock or its price changes",
    "Schreib mir, wenn ein Buch hier wieder da ist oder sich sein Preis ändert",
  ],
  "wishList.notifyOn": [
    "One email per restock or price change, to your account's address.",
    "Eine E-Mail pro Wiederverfügbarkeit oder Preisänderung, an die Adresse deines Kontos.",
  ],
  "wishList.notifyOff": ["Off: no emails about this list.", "Aus: keine E-Mails zu dieser Liste."],
  "wishList.share": ["Share this list by link", "Diese Liste per Link teilen"],
  "wishList.shared": [
    "Anyone with the link can see this list, your notes and your first name. Turn sharing off to make the link stop working.",
    "Alle mit dem Link sehen diese Liste, deine Notizen und deinen Vornamen. Schalte das Teilen aus, damit der Link nicht mehr funktioniert.",
  ],
  "wishList.private": ["Private: only you can see it.", "Privat: Nur du siehst sie."],
  "wishList.shareLink": ["Share link", "Link zum Teilen"],
  "wishList.copy": ["Copy", "Kopieren"],
  "wishList.deleteConfirm.one": [
    "Delete “{name}” and its 1 book?",
    "„{name}“ und das 1 Buch darauf löschen?",
  ],
  "wishList.deleteConfirm.other": [
    "Delete “{name}” and its {count} books?",
    "„{name}“ und die {count} Bücher darauf löschen?",
  ],
  "wishList.delete": ["Delete list", "Liste löschen"],
  "wishList.empty": ["Nothing on this list yet", "Noch nichts auf dieser Liste"],
  "wishList.emptyMain": [
    "Tap the heart on a book to keep it here for later.",
    "Tipp auf das Herz bei einem Buch, um es hier für später zu merken.",
  ],
  "wishList.emptyOther": [
    "Use “Move to” on another list, or tap a heart and move the book here.",
    "Nutze „Verschieben nach“ auf einer anderen Liste, oder tipp auf ein Herz und verschieb das Buch hierher.",
  ],
  "wishView.error": [
    "Couldn't load your wishlists",
    "Deine Merklisten konnten nicht geladen werden",
  ],
  "wishView.lists": ["Your lists", "Deine Listen"],
  "wishView.shared": ["(shared)", "(geteilt)"],
  "wishView.placeholder": ["List name, e.g. Gifts for Tom", "Listenname, z. B. Geschenke für Tom"],
  "wishView.newName": ["New list name", "Name der neuen Liste"],
  "wishView.create": ["Create", "Erstellen"],
  "wishView.new": ["+ New list", "+ Neue Liste"],
  "wishView.nothing": [
    "Nothing saved yet. Tap the heart on a book to start your wishlist, or make a named list for a trip, a gift or a book club.",
    "Noch nichts gemerkt. Tipp auf das Herz bei einem Buch, um deine Merkliste zu beginnen, oder leg eine Liste für eine Reise, ein Geschenk oder einen Buchclub an.",
  ],
});

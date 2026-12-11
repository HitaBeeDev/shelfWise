import { area } from "../../define";

export const catalogGeneral = area({
  "catalog.meta.title": ["All books", "Alle Bücher"],
  "catalog.meta.description": [
    "Browse every English and German book in the shop, with filters for price, format, language and length.",
    "Stöbere in allen englischen und deutschen Büchern im Shop, mit Filtern für Preis, Format, Sprache und Länge.",
  ],
  "catalog.meta.genreTitle": ["{name} books", "{name}: Bücher"],
  "catalog.meta.genreDescription": [
    "{name} books in English and German. Filter by price, format, language and length.",
    "{name}: Bücher auf Englisch und Deutsch. Filtere nach Preis, Format, Sprache und Länge.",
  ],
  "catalog.error": ["Couldn't load the catalog", "Der Katalog konnte nicht geladen werden"],
  "catalog.errorGenre": ["Couldn't load this genre", "Dieses Genre konnte nicht geladen werden"],
  "catalog.sidebar": ["Genres and filters", "Genres und Filter"],
  "catalog.genres": ["Genres", "Genres"],
  "catalog.allBooks": ["All books", "Alle Bücher"],
  "catalog.all": ["All", "Alle"],
  "catalog.books": ["books", "Bücher"],
  "catalog.explore": ["Explore the shelves", "Die Regale durchstöbern"],
  "catalog.crumb": ["The catalogue", "Der Katalog"],
  "catalog.find": ["Find your next read", "Finde dein nächstes Buch"],
  "catalog.nothing1": ["Nothing on", "Nichts in"],
  "catalog.nothing2": ["this shelf", "diesem Regal"],
  "catalog.count.one": ["1 book", "1 Buch"],
  "catalog.count.other": ["{count} books", "{count} Bücher"],
  "catalog.matchFilters": [" match your filters", " passen zu deinen Filtern"],
  // What a count means (D11): Open Library's matching works, or the shop's own books.
  "catalog.count.works": [
    "About {count} matching works on Open Library",
    "Rund {count} passende Werke bei Open Library",
  ],
  "catalog.count.browsable": [
    " · the first {count} to browse",
    " · die ersten {count} zum Stöbern",
  ],
  // Discover's line: no count (works may sit on two shelves). Open Library is credited
  // in the footer and in the sort menu.
  "catalog.count.discover": ["Something for every reader", "Für jeden Geschmack etwas"],
  "catalog.count.shop.one": ["1 book in the Shelfwise demo shop", "1 Buch im Shelfwise-Demoshop"],
  "catalog.count.shop.other": [
    "{count} books in the Shelfwise demo shop",
    "{count} Bücher im Shelfwise-Demoshop",
  ],
  "catalog.source.shopData": [
    "Price, delivery, rating and the other shop filters use Shelfwise's demo data, so these are the books already in the shop, not all of Open Library.",
    "Preis, Lieferung, Bewertung und die anderen Shop-Filter nutzen die Demodaten von Shelfwise: Das sind die Bücher, die schon im Shop sind, nicht ganz Open Library.",
  ],
  "catalog.source.unavailable": [
    "Open Library isn't answering right now, so these are the books already in the shop.",
    "Open Library antwortet gerade nicht: Das sind die Bücher, die schon im Shop sind.",
  ],
  "catalog.shelves.label": ["Shelves", "Regale"],
  "catalog.shelf.discover": ["Discover", "Entdecken"],
  "catalog.shelf.new": ["New releases", "Neuerscheinungen"],
  "catalog.shelf.popular": ["Most read", "Meistgelesen"],
  "catalog.shelf.modern-fiction": ["Modern fiction", "Moderne Belletristik"],
  "catalog.shelf.non-fiction": ["Non-fiction", "Sachbuch"],
  "catalog.shelf.classics": ["Classics", "Klassiker"],
  "catalog.matchFilter.one": [" matches your filters", " passt zu deinen Filtern"],
  "catalog.noMatch": ["No books match these filters", "Keine Bücher passen zu diesen Filtern"],
  "catalog.empty": ["No books here yet", "Hier gibt es noch keine Bücher"],
  "catalog.noMatchHint": [
    "Try a wider price range or another format. Or describe what you want and let search find it.",
    "Probier eine größere Preisspanne oder ein anderes Format. Oder beschreib, was du suchst, und lass die Suche es finden.",
  ],
  "catalog.emptyHint": [
    "This shelf is still empty. Have a look around the rest of the shop.",
    "Dieses Regal ist noch leer. Sieh dich im restlichen Shop um.",
  ],
  "catalog.clearFilters": ["Clear filters", "Filter zurücksetzen"],
  "catalog.browseAll": ["Browse all books", "Alle Bücher ansehen"],
  "catalog.activeFilters": ["Active filters", "Aktive Filter"],
  "catalog.removeFilter": ["{label}. Remove this filter", "{label}. Diesen Filter entfernen"],
  "catalog.clearAll": ["Clear all", "Alle entfernen"],
  "catalog.filtersActive.one": ["1 filter active", "1 Filter aktiv"],
  "catalog.filtersActive.other": ["{count} filters active", "{count} Filter aktiv"],
  "catalog.backToTop": ["Back to top", "Nach oben"],
  "catalog.filters": ["Filters", "Filter"],
  "catalog.showBooks.one": ["Show 1 book", "1 Buch anzeigen"],
  "catalog.showBooks.other": ["Show {count} books", "{count} Bücher anzeigen"],
});

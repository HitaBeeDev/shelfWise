import { area } from "../../define";

export const catalogFacetPicker = area({
  // Facet picker
  "facet.remove": ["Remove {legend} filter {label}", "Filter {legend} entfernen: {label}"],
  "facet.find.authors": ["Find authors", "Autor:innen finden"],
  "facet.find.publishers": ["Find publishers", "Verlage finden"],
  "facet.none.authors": ["No authors match “{typed}”", "Keine Autor:innen passen zu „{typed}“"],
  "facet.none.publishers": ["No publishers match “{typed}”", "Keine Verlage passen zu „{typed}“"],
  "facet.more.authors": [
    "{count} more authors: type to find them",
    "{count} weitere Autor:innen: Tippe, um sie zu finden",
  ],
  "facet.more.publishers": [
    "{count} more publishers: type to find them",
    "{count} weitere Verlage: Tippe, um sie zu finden",
  ],

  // Filter panel: what each half filters (D11)
  "filter.section.live": ["Every book", "Alle Bücher"],
  "filter.section.liveNote": [
    "Searches all of Open Library's English and German books.",
    "Durchsucht alle englischen und deutschen Bücher bei Open Library.",
  ],
  "filter.section.shop": ["Demo shop", "Demoshop"],
  "filter.section.shopNote": [
    "Shelfwise's simulated prices, stock and reviews: these show the books already in the shop.",
    "Simulierte Preise, Lagerbestände und Rezensionen von Shelfwise: Sie zeigen die Bücher, die schon im Shop sind.",
  ],
  "filter.format": ["Format", "Format"],
  "filter.anyFormat": ["Any format", "Jedes Format"],
  "filter.language": ["Language", "Sprache"],
  "filter.anyLanguage": ["Any language", "Jede Sprache"],
  "filter.lang.en": ["English", "Englisch"],
  "filter.lang.de": ["Deutsch", "Deutsch"],
  "filter.length": ["Length", "Länge"],
  "filter.anyLength": ["Any length", "Jede Länge"],
  "filter.short": ["Short (under 200 pages)", "Kurz (unter 200 Seiten)"],
  "filter.medium": ["Medium (200–400)", "Mittel (200–400)"],
  "filter.long": ["Long (over 400)", "Lang (über 400)"],
  "filter.published": ["Published", "Erschienen"],
  "filter.anyYear": ["Any year", "Jedes Jahr"],
  "filter.since": ["Since {year}", "Seit {year}"],
  "filter.age": ["Age", "Alter"],
  "filter.anyAge": ["Any age", "Jedes Alter"],
  "age.0-5": ["Up to 5 years", "Bis 5 Jahre"],
  "age.6-8": ["6–8 years", "6–8 Jahre"],
  "age.9-11": ["9–11 years", "9–11 Jahre"],
  "age.12+": ["12 years and up", "Ab 12 Jahren"],
  "filter.edition": ["Edition", "Ausgabe"],
  "filter.anyEdition": ["Any edition", "Jede Ausgabe"],
  "filter.signed": ["Signed copies", "Signierte Exemplare"],
  "filter.special": ["Special editions", "Sonderausgaben"],
  "filter.rating": ["Rating", "Bewertung"],
  "filter.anyRating": ["Any rating", "Jede Bewertung"],
  "filter.starsUp": ["{n}★ and up", "Ab {n}★"],
  "filter.priceRange": ["Price range", "Preisspanne"],
  "filter.price": ["Price (€)", "Preis (€)"],
  "filter.min": ["Min", "Min."],
  "filter.max": ["Max", "Max."],
  "filter.minLabel": ["Minimum price in euros", "Mindestpreis in Euro"],
  "filter.maxLabel": ["Maximum price in euros", "Höchstpreis in Euro"],
  "filter.applyPrice": ["Apply price", "Preis anwenden"],
  "filter.delivery": ["Delivery", "Lieferung"],
  "filter.readyToShip": ["Ready to ship", "Versandbereit"],
  // Demo stock and shipping: simulated, said so where the date is.
  "filter.arrivesBy": ["Arrives by {date} · demo", "Lieferung bis {date} · Demo"],
  "filter.anyTime": ["Any time, incl. unavailable", "Jederzeit, auch nicht lieferbare"],
  "filter.awardWinners": ["Award winners", "Preisträger"],
  "filter.author": ["Author", "Autor:in"],
  "filter.publisher": ["Publisher", "Verlag"],

  // Chips
  "chip.inclUnavailable": ["Incl. unavailable", "Auch nicht lieferbare"],
  "chip.upTo": ["Up to {price}", "Bis {price}"],
  "chip.from": ["From {price}", "Ab {price}"],
  "chip.pagesRange": ["{min}–{max} pages", "{min}–{max} Seiten"],
  "chip.pagesUnder": ["Under {n} pages", "Unter {n} Seiten"],
  "chip.pagesOver": ["Over {n} pages", "Über {n} Seiten"],
  "chip.age": ["Age {range}", "Alter: {range}"],

  // Sort
  "sort.label": ["Sort by", "Sortieren nach"],
  // Open Library members' reading (D11), never shown as sales.
  "sort.relevance": ["Most read", "Meistgelesen"],
});

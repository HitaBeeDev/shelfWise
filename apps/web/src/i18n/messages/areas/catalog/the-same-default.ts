import { area } from "../../define";

export const catalogTheSameDefault = area({
  // The same default on Discover, where it is the shop's mix of shelves (each most read),
  // not one most-read list.
  "sort.curated": ["Our selection", "Unsere Auswahl"],
  "sort.group.live": ["Open Library", "Open Library"],
  "sort.group.shop": ["Shelfwise demo shop", "Shelfwise-Demoshop"],
  "sort.bestselling": ["Bestselling", "Bestseller"],
  "sort.price_asc": ["Price: low to high", "Preis: aufsteigend"],
  "sort.price_desc": ["Price: high to low", "Preis: absteigend"],
  "sort.newest": ["Newest", "Neueste"],
  "sort.rating": ["Best rated", "Am besten bewertet"],
  "sort.added": ["Recently added", "Zuletzt hinzugefügt"],
  "sort.title": ["Title: A–Z", "Titel: A–Z"],
  "sort.author": ["Author: A–Z", "Autor:in: A–Z"],
});

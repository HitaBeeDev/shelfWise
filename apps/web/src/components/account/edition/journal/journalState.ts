import { journalEvents } from "../data/journal-events";
import type { EditionData } from "./journal.types";

export function journalState(data: EditionData) {
  const sources = [data.wishlist.query, data.shelf.query, data.following, data.orders, data.wallet];
  const pending = sources.some((q) => q.isPending);
  const failed = sources.filter((q) => q.isError).length;
  const latest = data.orders.data?.items[0];
  const events = journalEvents({
    lists: data.wishlist.lists,
    entries: data.shelf.query.data?.entries,
    following: data.following.data?.items,
    orders: data.orders.data?.items,
    cards: data.wallet.data?.cards,
  }).filter((e) => !(latest && e.id === `ordered-${latest.number}`));
  const empty = !pending && events.length === 0 && !latest;
  return { sources, pending, failed, latest, events, empty };
}

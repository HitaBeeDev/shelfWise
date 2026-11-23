import { sameAddress, SAVED_ADDRESSES_MAX, type SavedAddress } from "@shelfwise/shared";

import { db, nextId } from "../db";
import { conflict, handle, notFound } from "../define";

/*
 * ★ Saved addresses (CHECKLIST 25.7), like the API (SavedAddressesService): at most 10,
 * the first is the default, one default at a time, no duplicates.
 */

const mine = (userId: string) => db.savedAddresses.get(userId) ?? [];
const sorted = (list: SavedAddress[]) =>
  [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
const makeDefault = (list: SavedAddress[], id: string) => {
  for (const a of list) a.isDefault = a.id === id;
};

export const addressHandlers = [
  handle("account.addresses", ({ user }) => ({ addresses: sorted(mine(user!.id)) })),

  handle("account.addressAdd", ({ user, body }) => {
    const list = mine(user!.id);
    const { label, isDefault, ...address } = body;
    const existing = list.find((a) => sameAddress(a, address));
    if (existing) {
      if (label && !existing.label) existing.label = label;
      if (isDefault) makeDefault(list, existing.id);
      return existing;
    }
    if (list.length >= SAVED_ADDRESSES_MAX) {
      throw conflict(`You have ${SAVED_ADDRESSES_MAX} saved addresses. Delete one first.`);
    }
    const saved: SavedAddress = {
      ...address,
      id: nextId("adr"),
      label: label || null,
      isDefault: list.length === 0,
    };
    if (!saved.line2) delete saved.line2;
    db.savedAddresses.set(user!.id, [saved, ...list]);
    if (isDefault) makeDefault(mine(user!.id), saved.id);
    return saved;
  }),

  handle("account.addressUpdate", ({ user, params, body }) => {
    const list = mine(user!.id);
    const a = list.find((x) => x.id === params.id);
    if (!a) throw notFound("Saved address");
    const { isDefault, label, line2, ...rest } = body;
    Object.assign(a, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));
    if (label !== undefined) a.label = label || null;
    if (line2 !== undefined) {
      if (line2) a.line2 = line2;
      else delete a.line2;
    }
    if (isDefault) makeDefault(list, a.id);
    return a;
  }),

  handle("account.addressDelete", ({ user, params }) => {
    const list = mine(user!.id);
    const gone = list.find((x) => x.id === params.id);
    if (!gone) return;
    const rest = list.filter((x) => x !== gone);
    if (gone.isDefault && rest[0]) rest[0].isDefault = true;
    db.savedAddresses.set(user!.id, rest);
  }),
];

import { answer, openShop } from "./answer";
import { db, restoreDb, SHOP_VERSION } from "./db";
import { onLater } from "./events";
import { resumePayments } from "./handlers/orders";

/*
 * The hosted demo's API, running in the visitor's own browser: no server, no database, no
 * cost. Their cart, account and orders are kept in this browser only (IndexedDB), shared by
 * its tabs.
 */

type Saved = { version: string; revision: string; db: typeof db; cookies: Record<string, string> };

const STORE = "shop";
const KEY = "state";
const REVISION_KEY = "shelfwise:demo-revision";
const LOCK = "shelfwise:demo-api";

let cookies: Record<string, string> = {};
/** The stored state this tab has in memory. */
let revision: string | null = null;

const storedRevision = () => {
  try {
    return localStorage.getItem(REVISION_KEY);
  } catch {
    return revision; // storage blocked: this tab's memory is all there is
  }
};

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("shelfwise-demo", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error ?? new Error("IndexedDB unavailable"));
  });
}

async function inStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const store = await openStore();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = store.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB failed"));
    });
  } finally {
    store.close();
  }
}

/** Takes over what another tab, or an earlier visit, saved last. */
async function load() {
  const latest = storedRevision();
  if (latest === revision) return;
  const first = revision === null;
  const saved = (await inStore("readonly", (s) => s.get(KEY)).catch(() => undefined)) as
    Saved | undefined;
  revision = latest;
  // A new catalog starts a new demo: old carts may name books that are gone.
  if (saved?.version !== SHOP_VERSION) return;
  restoreDb(saved.db);
  cookies = saved.cookies;
  if (first) resumePayments();
}

async function save() {
  const next = crypto.randomUUID();
  const state: Saved = { version: SHOP_VERSION, revision: next, db, cookies };
  try {
    await inStore("readwrite", (s) => s.put(state, KEY));
    localStorage.setItem(REVISION_KEY, next);
    revision = next;
  } catch {
    // Private mode or a full disk: the demo still works until the tab closes.
  }
}

function keepCookies(headers: Headers) {
  for (const cookie of headers.getSetCookie()) {
    const [pair = ""] = cookie.split(";");
    const [name = "", value = ""] = pair.split("=");
    if (cookie.includes("Max-Age=0")) {
      cookies = Object.fromEntries(Object.entries(cookies).filter(([key]) => key !== name));
    } else cookies = { ...cookies, [name]: decodeURIComponent(value) };
  }
}

/** One request at a time across this browser's tabs, so none overwrites another's change. */
const alone = <T>(work: () => Promise<T>): Promise<T> =>
  navigator.locks ? navigator.locks.request(LOCK, work) : work();

// A simulated payment goes on after its request was answered.
onLater((change) =>
  alone(async () => {
    await load();
    change();
    await save();
  }),
);

/** `fetch` for API addresses, answered here. */
export async function browserFetch(url: string, init: RequestInit): Promise<Response> {
  init.signal?.throwIfAborted();
  // Nothing saved means nobody is signed in: most visits never need the shop's data for it.
  if (url.endsWith("/auth/refresh") && storedRevision() === null && revision === null) {
    return new Response(null, { status: 401 });
  }
  const request = new Request(url, { ...init, keepalive: false });
  await openShop();
  return alone(async () => {
    await load();
    const { response, headers } = await answer(request, cookies);
    keepCookies(headers);
    if (request.method !== "GET" || headers.getSetCookie().length > 0) await save();
    return response;
  });
}

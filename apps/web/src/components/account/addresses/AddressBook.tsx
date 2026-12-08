"use client";

import { SAVED_ADDRESSES_MAX, type SavedAddress } from "@shelfwise/shared";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { squareButton } from "@/components/account/wishlist/WishlistDialog";
import { AddressBlock } from "@/components/shop/AddressBlock";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { EASE, reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { AddressFormDialog, RemoveAddressDialog } from "./AddressDialogs";
import { mergePresence, type Shown } from "./presence";

/** How long "Saved" stays on an edited address. */
const NOTE_MS = 2000;
const LEAVE_MS = 180;
const REFLOW_MS = 300;

/**
 * The page's few motions, next to the component (React dedupes the <style>). An added
 * address rises 8px into place (250ms), the empty state the same way; a removed one
 * fades (180ms); the Default mark crossfades (180ms, a transition on the card). The
 * remaining addresses glide to their new places in script (FLIP, 300ms).
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-ab-in] { animation: ab-in 250ms ${EASE} backwards; }
  [data-ab-out] { animation: ab-out ${LEAVE_MS}ms ${EASE} forwards; }
  [data-ab-note] { animation: ab-in 200ms ${EASE} backwards; }
}
@keyframes ab-in { from { opacity: 0; translate: 0 8px; } }
@keyframes ab-out { to { opacity: 0; } }
`;

type FormState = { key: number; open: boolean; address?: SavedAddress };

/**
 * ★ Account → Addresses (CHECKLIST 25.7), deliberately quiet: a toolbar ("Saved
 * addresses", the real count, "+ Add an address" on the right, the same in every state)
 * on a thin rule, then the addresses on a two-column grid of thin-bordered rectangles,
 * default first, each with its label (when it has one), the address, a Default mark and
 * Edit, Set as default, Remove. Empty: three lines of type, nothing more.
 *
 * Every change waits for the API: add and edit in the compact dialog (errors on their
 * fields), removal after a compact confirmation, default straight from the card with a
 * pending label. Checkout reads the same query, so it follows. See docs/DESIGN.md.
 */
export function AddressBook() {
  const book = useSavedAddresses();
  const t = useT();
  const toast = useToast();
  const localize = useLocalizeMessage();
  const headingId = useId();
  const addRef = useRef<HTMLButtonElement>(null);

  const [form, setForm] = useState<FormState>({ key: 0, open: false });
  const [removing, setRemoving] = useState<{ open: boolean; address: SavedAddress | null }>({
    open: false,
    address: null,
  });
  const [settingDefault, setSettingDefault] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // What the grid shows: the saved addresses, plus any just removed while they fade.
  const data = book.query.data?.addresses;
  const [source, setSource] = useState<SavedAddress[] | null>(null);
  const [shown, setShown] = useState<Shown<SavedAddress>[]>([]);
  const [arrived, setArrived] = useState<ReadonlySet<string>>(new Set());
  if (data && data !== source) {
    setSource(data);
    if (source === null) {
      setShown(data.map((item) => ({ item, leaving: false })));
    } else {
      const before = new Set(shown.map((s) => s.item.id));
      setArrived(new Set(data.filter((a) => !before.has(a.id)).map((a) => a.id)));
      setShown(mergePresence(shown, data));
    }
  }

  useEffect(() => {
    if (!shown.some((s) => s.leaving)) return;
    const timer = setTimeout(
      () => setShown((list) => list.filter((s) => !s.leaving)),
      reducedMotion() ? 0 : LEAVE_MS,
    );
    return () => clearTimeout(timer);
  }, [shown]);

  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // FLIP: when the grid changes, each remaining address glides from where it was.
  const listRef = useRef<HTMLUListElement>(null);
  const places = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const list = listRef.current;
    const next = new Map<string, { x: number; y: number }>();
    for (const el of list?.querySelectorAll<HTMLElement>(":scope > [data-id]") ?? []) {
      const id = el.dataset.id ?? "";
      const at = { x: el.offsetLeft, y: el.offsetTop };
      const was = places.current.get(id);
      if (was && (was.x !== at.x || was.y !== at.y) && !reducedMotion()) {
        el.animate([{ translate: `${was.x - at.x}px ${was.y - at.y}px` }, { translate: "0 0" }], {
          duration: REFLOW_MS,
          easing: EASE,
        });
      }
      next.set(id, at);
    }
    places.current = next;
  }, [shown]);

  // A resized window moves the cards without animating; remember where they now are.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => {
      for (const el of list.querySelectorAll<HTMLElement>(":scope > [data-id]")) {
        places.current.set(el.dataset.id ?? "", { x: el.offsetLeft, y: el.offsetTop });
      }
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [shown.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const addresses = data ?? [];
  const full = addresses.length >= SAVED_ADDRESSES_MAX;
  const say = (key: MessageKey) => setAnnounce(t(key));

  const openForm = (address?: SavedAddress) =>
    setForm((f) => ({ key: f.key + 1, open: true, address }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  const makeDefault = async (address: SavedAddress) => {
    setSettingDefault(address.id);
    try {
      await book.update.mutateAsync({ id: address.id, body: { isDefault: true } });
      say("addresses.announce.default");
    } catch (error) {
      toast({
        title: t("addresses.defaultFailed"),
        description: error instanceof Error ? localize(error.message) : undefined,
        variant: "error",
      });
    } finally {
      setSettingDefault(null);
    }
  };

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink pb-3">
      <h2 id={headingId} className="flex items-baseline gap-2 text-base font-medium">
        {t("addresses.saved")}
        {addresses.length > 0 && (
          <span className="text-ink-muted tabular-nums">
            {String(addresses.length).padStart(2, "0")}
          </span>
        )}
      </h2>
      <button
        ref={addRef}
        type="button"
        disabled={full || !data}
        onClick={() => openForm()}
        className={squareButton("ink")}
      >
        <span aria-hidden>+</span>
        {t("addresses.add")}
      </button>
    </div>
  );

  let body;
  if (book.query.isPending) {
    body = (
      <div className="grid gap-4 py-6 md:grid-cols-2">
        <Skeleton className="h-48 rounded-none" />
        <Skeleton className="h-48 rounded-none" />
      </div>
    );
  } else if (book.query.isError && !data) {
    body = (
      <div className="py-6">
        <ErrorState title={t("addresses.error")} onRetry={() => void book.query.refetch()} />
      </div>
    );
  } else if (shown.length === 0) {
    body = (
      <div data-ab-in="" className="grid justify-items-start gap-1 py-6">
        <p className="text-lg font-medium">{t("addresses.empty")}</p>
        <p className="text-ink-muted">{t("addresses.emptyHint")}</p>
        <p className="mt-3 text-xs text-ink-muted">{t("addresses.demoNote")}</p>
      </div>
    );
  } else {
    body = (
      <ul ref={listRef} className="relative grid gap-4 py-6 md:grid-cols-2">
        {shown.map(({ item: a, leaving }) => (
          <li
            key={a.id}
            data-id={a.id}
            data-ab-in={arrived.has(a.id) ? "" : undefined}
            data-ab-out={leaving ? "" : undefined}
            inert={leaving}
            className="flex flex-col border border-line p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 font-medium [overflow-wrap:anywhere]">
                {a.label ?? t("addresses.address")}
              </h3>
              <span
                aria-hidden={!a.isDefault}
                className={cn(
                  "shrink-0 border border-ink/30 px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase",
                  "transition-opacity duration-180 ease-page motion-reduce:transition-none",
                  a.isDefault ? "opacity-100" : "opacity-0",
                )}
              >
                {t("addresses.default")}
              </span>
            </div>
            <AddressBlock address={a} className="mt-3 text-sm leading-relaxed" />
            {note === a.id && (
              <p data-ab-note="" className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                  <path
                    d="M3 8.5l3 3 7-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="square"
                  />
                </svg>
                {t("addresses.savedNote")}
              </p>
            )}
            <div className="mt-auto pt-5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
                <button type="button" onClick={() => openForm(a)} className={LINK}>
                  {t("common.edit")}
                  <span className="sr-only"> {a.label ?? a.line1}</span>
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    disabled={settingDefault !== null}
                    aria-busy={settingDefault === a.id || undefined}
                    onClick={() => void makeDefault(a)}
                    className={LINK}
                  >
                    {settingDefault === a.id
                      ? t("addresses.settingDefault")
                      : t("addresses.makeDefault")}
                    <span className="sr-only"> {a.label ?? a.line1}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRemoving({ open: true, address: a })}
                  className="ml-auto text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {t("common.remove")}
                  <span className="sr-only"> {a.label ?? a.line1}</span>
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby={headingId} className="pt-8 md:pt-10">
      <style href="address-book" precedence="default">
        {CSS}
      </style>
      {toolbar}
      {full && (
        <p className="pt-3 text-sm text-ink-muted">
          {t("addresses.full", { max: SAVED_ADDRESSES_MAX })}
        </p>
      )}
      {body}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <AddressFormDialog
        key={form.key}
        open={form.open}
        initial={form.address}
        offerDefault={!form.address && addresses.length > 0}
        onClose={closeForm}
        onSubmit={({ isDefault, ...body }) =>
          form.address
            ? book.update.mutateAsync({
                id: form.address.id,
                body: { ...body, line2: body.line2 ?? "", label: body.label ?? "" },
              })
            : book.add.mutateAsync({ ...body, isDefault })
        }
        onSaved={() => {
          closeForm();
          if (form.address) {
            const id = form.address.id;
            setNote(id);
            clearTimeout(noteTimer.current);
            noteTimer.current = setTimeout(() => setNote(null), NOTE_MS);
            say("addresses.announce.saved");
          } else {
            say("addresses.announce.added");
          }
        }}
      />
      <RemoveAddressDialog
        key={removing.address?.id ?? "none"}
        open={removing.open}
        address={removing.address}
        othersRemain={addresses.length > 1}
        onClose={() => setRemoving((r) => ({ ...r, open: false }))}
        onConfirm={async () => {
          if (!removing.address) return;
          await book.remove.mutateAsync(removing.address.id);
          setRemoving((r) => ({ ...r, open: false }));
          say("addresses.announce.removed");
          // The card that opened the dialog is gone; focus goes to the toolbar.
          setTimeout(() => addRef.current?.focus(), 0);
        }}
      />
    </section>
  );
}

const LINK =
  "text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color,opacity] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";

"use client";

import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";

import { InterestsForm } from "@/components/account/InterestsForm";
import { Disclosure } from "@/components/account/settings/Disclosure";
import {
  type SaveStatus,
  SettingSwitch,
  useSavedToggle,
} from "@/components/account/settings/SettingSwitch";
import { squareButton, WishlistDialog } from "@/components/account/wishlist/WishlistDialog";
import { useUser } from "@/components/providers/AuthProvider";
import { useDismissals } from "@/components/shop/personal/use-dismissals";
import { usePersonalization } from "@/components/shop/personal/use-personalization";
import { useViewHistory } from "@/components/shop/personal/use-view-history";
import { useToast } from "@/components/ui/Toast";
import { Link, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { clearDismissed } from "@/lib/dismissed";
import { personalKeys } from "@/lib/query-keys";
import { clearRecentlyViewed } from "@/lib/recently-viewed";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const TEXT_ACTION =
  "text-sm text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color,opacity] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";

/**
 * ★ Account → Your data (CHECKLIST §4.8), a privacy control centre in the settings family:
 * flat rows on thin rules, never cards. "Privacy preferences" first: each optional kind
 * of data with its name, one line on what it does, its real state and control on the
 * right, and "How this works" folding out what's kept and why (the detail stays, the
 * repetition goes). Then "Delete my history", set apart as the one destructive action.
 * Then what an account and its orders need (no switch: there's nothing to turn off),
 * with where to manage it, and the privacy policy.
 *
 * Every switch shows the saved state from the API: busy while it answers, "Saved" when
 * it has, back to the saved state with a toast when it refuses. The same hooks drive the
 * homepage, so the shop follows at once.
 */
export function PrivacyCenter() {
  const { user } = useUser();
  const t = useT();
  if (!user) return null;

  return (
    <div className="grid gap-10 pt-8 md:pt-10">
      <section aria-labelledby="data-optional">
        <GroupHeading id="data-optional" title={t("data.optional")} hint={t("data.optionalHint")} />
        <PersonalizationRow />
        <HistoryRow />
        <InterestsRow userId={user.id} />
        <HiddenRow />
      </section>

      <DeleteHistory />

      <section aria-labelledby="data-needed">
        <GroupHeading id="data-needed" title={t("data.needed")} hint={t("data.neededHint")} />
        <dl>
          {NEEDED.map((row) => (
            <div
              key={row.title}
              className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[14rem_minmax(0,1fr)_auto]"
            >
              <dt className="font-medium">{t(row.title)}</dt>
              <dd className="grid max-w-prose gap-0.5 text-sm">
                <p>{t(row.stored)}</p>
                <p className="text-ink-muted">{t(row.why)}</p>
              </dd>
              <dd className="flex flex-wrap gap-x-4 gap-y-1 pt-1 sm:justify-end sm:pt-0">
                {row.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(TEXT_ACTION, "whitespace-nowrap")}
                  >
                    {t(link.label)}
                  </Link>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="pt-4 text-sm text-ink-muted">
          {t("data.more")}{" "}
          <Link href={routes.privacy()} className={TEXT_ACTION}>
            {t("data.policy")}
          </Link>
        </p>
      </section>
    </div>
  );
}

/** What an account and its orders need: no switch, but where to see and change it. */
const NEEDED: {
  title: MessageKey;
  stored: MessageKey;
  why: MessageKey;
  links: { href: string; label: MessageKey }[];
}[] = [
  {
    title: "data.account.title",
    stored: "data.account.stored",
    why: "data.account.why",
    links: [{ href: routes.accountSettings(), label: "accountPage.settings" }],
  },
  {
    title: "data.orders.title",
    stored: "data.orders.stored",
    why: "data.orders.why",
    links: [{ href: routes.accountOrders(), label: "accountPage.orders" }],
  },
  {
    title: "data.saved.title",
    stored: "data.saved.stored",
    why: "data.saved.why",
    links: [
      { href: routes.accountAddresses(), label: "accountPage.addresses" },
      { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
    ],
  },
  {
    title: "data.reading.title",
    stored: "data.reading.stored",
    why: "data.reading.why",
    links: [
      { href: routes.accountWishlist(), label: "accountPage.wishlist" },
      { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      { href: routes.accountFollowing(), label: "accountPage.following" },
    ],
  },
];

function GroupHeading({ id, title, hint }: { id: string; title: string; hint: string }) {
  return (
    <div className="grid gap-1 border-b border-ink pb-3">
      <h2 id={id} className="text-base font-medium">
        {title}
      </h2>
      <p className="text-sm text-ink-muted">{hint}</p>
    </div>
  );
}

/**
 * One setting: its name and what it does on the left (with any consequence, its state
 * line and "How this works"), its control on the right on every width, and anything
 * larger (the genre picker) under it at full width.
 */
function SettingRow({
  id,
  title,
  description,
  note,
  control,
  details,
  children,
}: {
  id: string;
  title: ReactNode;
  description: ReactNode;
  note?: ReactNode;
  control?: (ids: { titleId: string; descriptionId: string }) => ReactNode;
  details?: ReactNode;
  children?: ReactNode;
}) {
  const t = useT();
  const titleId = useId();
  const descriptionId = useId();
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-b border-line py-4"
    >
      <div className="grid content-start gap-1">
        <h3 id={titleId} className="font-medium">
          {title}
        </h3>
        <div id={descriptionId} className="grid gap-0.5 text-sm">
          <p className="text-ink-muted">{description}</p>
          {note}
        </div>
        {details && (
          <Disclosure label={t("data.howItWorks")} className="pt-1">
            {details}
          </Disclosure>
        )}
      </div>
      <div className="flex items-start justify-end">{control?.({ titleId, descriptionId })}</div>
      {children && <div className="col-span-2">{children}</div>}
    </section>
  );
}

/** The switch with its state in words ("On" / "Off", then "Saved" for a moment). */
function SwitchControl({
  on,
  busy,
  status,
  disabled,
  onClick,
  titleId,
  descriptionId,
}: {
  on: boolean;
  busy: boolean;
  status: SaveStatus;
  disabled?: boolean;
  onClick: () => void;
  titleId: string;
  descriptionId: string;
}) {
  const t = useT();
  return (
    <div className="flex items-center gap-2.5">
      <span aria-live="polite" className="text-xs text-ink-muted tabular-nums">
        {status === "saved" ? (
          <span data-st-note="" className="inline-flex items-center gap-1 text-ink">
            <svg aria-hidden viewBox="0 0 16 16" className="size-3">
              <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
            </svg>
            {t("data.saved")}
          </span>
        ) : (
          <span aria-hidden>{t(on ? "data.on" : "data.off")}</span>
        )}
      </span>
      <SettingSwitch
        on={on}
        busy={busy}
        disabled={disabled}
        onClick={onClick}
        labelledBy={titleId}
        describedBy={descriptionId}
      />
    </div>
  );
}

/** A refused change: the switch is already back; say so quietly. */
function useFailureToast() {
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  return (error: unknown) =>
    toast({
      title: t("data.saveFailed"),
      description: error instanceof ApiError ? localize(error.message) : undefined,
      variant: "error",
    });
}

function PersonalizationRow() {
  const t = useT();
  const lang = useLang();
  const personalization = usePersonalization();
  const fail = useFailureToast();
  const toggle = useSavedToggle(personalization?.enabled ?? false, (next) =>
    personalization
      ? personalization.setAsync(next).catch((e: unknown) => {
          fail(e);
          throw e;
        })
      : Promise.resolve(),
  );
  const since =
    personalization?.enabled && personalization.since
      ? new Intl.DateTimeFormat(INTL_LOCALE[lang], {
          dateStyle: "long",
          timeZone: "Europe/Berlin",
        }).format(new Date(personalization.since))
      : null;

  return (
    <SettingRow
      id="personalization"
      title={t("settings.personalization")}
      description={t("data.personalization.desc")}
      note={
        <p className="text-ink-muted">
          {since
            ? t("personalSettings.onSince", { date: since })
            : t("settings.personalizationHint")}
        </p>
      }
      control={(ids) =>
        personalization ? (
          <SwitchControl {...toggle} onClick={() => void toggle.toggle()} {...ids} />
        ) : (
          <span className="text-xs text-ink-muted">{t("common.loading")}</span>
        )
      }
      details={
        <>
          <p>{t("personalSettings.body")}</p>
          <p>
            <span className="text-ink">{t("data.whatWeKeep")}:</span>{" "}
            {t("data.personalization.stored")}
          </p>
        </>
      }
    />
  );
}

function HistoryRow() {
  const t = useT();
  const history = useViewHistory();
  const fail = useFailureToast();
  const toggle = useSavedToggle(history?.remembering ?? false, (next) =>
    history
      ? history.setRememberingAsync(next).catch((e: unknown) => {
          fail(e);
          throw e;
        })
      : Promise.resolve(),
  );
  return (
    <SettingRow
      id="recently-viewed"
      title={t("data.viewed.title")}
      description={t("data.viewed.desc", { max: RECENTLY_VIEWED_MAX })}
      note={
        <>
          <p className="text-ink">{t("data.viewed.consequence")}</p>
          {history?.remembering && (
            <p className="pt-1">
              <button
                type="button"
                onClick={history.clear}
                disabled={history.pending}
                className={TEXT_ACTION}
              >
                {t("data.viewed.clearNow")}
              </button>
            </p>
          )}
        </>
      }
      control={(ids) =>
        history ? (
          <SwitchControl {...toggle} onClick={() => void toggle.toggle()} {...ids} />
        ) : (
          <span className="text-xs text-ink-muted">{t("common.loading")}</span>
        )
      }
      details={
        <>
          <p>
            <span className="text-ink">{t("data.whatWeKeep")}:</span>{" "}
            {t("data.viewed.stored", { max: RECENTLY_VIEWED_MAX })}
          </p>
          <p>
            <span className="text-ink">{t("data.why")}:</span> {t("data.viewed.why")}
          </p>
        </>
      }
    />
  );
}

function InterestsRow({ userId }: { userId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <SettingRow
      id="interests"
      title={t("settings.interests")}
      description={t("data.interests.desc")}
      control={() => (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className={cn(squareButton("outline"), "h-8 px-3 text-xs")}
        >
          {t(open ? "data.interests.close" : "data.interests.choose")}
        </button>
      )}
      details={
        <>
          <p>
            <span className="text-ink">{t("data.whatWeKeep")}:</span> {t("data.interests.stored")}
          </p>
          <p>
            <span className="text-ink">{t("data.why")}:</span> {t("data.interests.why")}
          </p>
        </>
      }
    >
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] duration-250" : "grid-rows-[0fr] duration-200",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity ease-page motion-reduce:transition-none",
            open ? "opacity-100 delay-50 duration-180" : "opacity-0 duration-100",
          )}
        >
          {/* Mounted only once opened, so the genres load when wanted. */}
          {open && (
            <div className="pt-4">
              <InterestsForm userId={userId} />
            </div>
          )}
        </div>
      </div>
    </SettingRow>
  );
}

function HiddenRow() {
  const t = useT();
  const toast = useToast();
  const { count, clear } = useDismissals();
  return (
    <SettingRow
      id="hidden-suggestions"
      title={t("settings.hidden")}
      description={t("data.hidden.desc")}
      note={
        <p className="text-ink" aria-live="polite">
          {count === null
            ? t("common.loading")
            : count === 0
              ? t("hidden.none")
              : t(count === 1 ? "hidden.one" : "hidden.other", { count })}
        </p>
      }
      control={() =>
        count !== null &&
        count > 0 && (
          <button
            type="button"
            disabled={clear.isPending}
            aria-busy={clear.isPending || undefined}
            onClick={() =>
              clear.mutate(undefined, {
                onSuccess: () => toast({ title: t("hidden.back"), variant: "success" }),
              })
            }
            className={TEXT_ACTION}
          >
            {t("hidden.show")}
          </button>
        )
      }
      details={
        <>
          <p>
            <span className="text-ink">{t("data.whatWeKeep")}:</span> {t("data.hidden.stored")}
          </p>
          <p>
            <span className="text-ink">{t("data.why")}:</span> {t("data.hidden.why")}
          </p>
        </>
      }
    />
  );
}

/**
 * "Delete my history": the books the reader looked at and the "Not interested" marks, on
 * the account and in this browser; the switches, interests, orders and lists stay. Set
 * apart under its own rule, after a compact confirmation.
 */
function DeleteHistory() {
  const t = useT();
  const toast = useToast();
  const localize = useLocalizeMessage();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: async () => {
      await Promise.all([
        endpoint("account.clearRecentlyViewed"),
        endpoint("account.clearDismissals"),
      ]);
      // Anything left in this browser from before signing in goes too.
      clearRecentlyViewed();
      clearDismissed();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personalKeys.all });
      setOpen(false);
      toast({ title: t("data.deleted"), variant: "success" });
    },
  });

  return (
    <section
      aria-labelledby="delete-history"
      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-3 border-y border-line py-4"
    >
      <div className="grid gap-1">
        <h2 id="delete-history" className="font-medium">
          {t("data.deleteHistory")}
        </h2>
        <p className="max-w-prose text-sm text-ink-muted">{t("data.deleteHistoryInfo")}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
        className={cn(
          squareButton(),
          "h-9 border-danger px-3 text-danger hover:bg-danger hover:text-paper",
        )}
      >
        {t("data.deleteShort")}
      </button>
      <WishlistDialog
        open={open}
        onClose={() => setOpen(false)}
        heading="plain"
        title={t("data.deleteTitle")}
        description={t("data.deleteHistoryInfo")}
        footer={
          <>
            <button
              type="button"
              data-autofocus=""
              onClick={() => setOpen(false)}
              className={squareButton("quiet")}
            >
              {t("data.keep")}
            </button>
            <button
              type="button"
              onClick={() => remove.mutate()}
              disabled={remove.isPending}
              aria-busy={remove.isPending || undefined}
              className={cn(
                squareButton(),
                "border-danger text-danger hover:bg-danger hover:text-paper",
              )}
            >
              {remove.isPending ? t("data.deleting") : t("data.deleteHistory")}
            </button>
          </>
        }
      >
        {remove.isError && (
          <p role="alert" className="px-6 py-3 text-sm font-medium text-danger">
            {t("data.deleteFailed")}
            {remove.error instanceof ApiError ? `: ${localize(remove.error.message)}` : ""}
          </p>
        )}
      </WishlistDialog>
    </section>
  );
}

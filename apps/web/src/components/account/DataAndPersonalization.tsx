"use client";

import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import {
  ClearViewedButton,
  RememberViewingSwitch,
} from "@/components/shop/personal/RememberViewingSwitch";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { Link, useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { clearDismissed } from "@/lib/dismissed";
import { personalKeys } from "@/lib/query-keys";
import { clearRecentlyViewed } from "@/lib/recently-viewed";
import { routes } from "@/lib/routes";

import { HiddenSuggestions } from "./HiddenSuggestions";
import { InterestsForm } from "./InterestsForm";
import { PersonalizationSettings } from "./PersonalizationSettings";

/**
 * ★ Account → Your data (CHECKLIST §4.8): in plain words, what the shop keeps about the
 * reader and why. First what's optional, each with its switch (or its list to empty),
 * then "Delete my history", then what an account and its orders need, with where to
 * manage it. The privacy policy has the legal detail; this page is the short version.
 */
export function DataAndPersonalization() {
  const { user } = useUser();
  const t = useT();
  if (!user) return null;

  return (
    <div className="grid content-start gap-8">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">{t("accountPage.data")}</h1>
        <p className="max-w-prose text-pretty text-ink-muted">{t("data.intro")}</p>
      </header>

      <section aria-labelledby="data-optional" className="grid gap-4">
        <GroupHeading id="data-optional" title={t("data.optional")} hint={t("data.optionalHint")} />
        <DataItem
          id="personalization"
          title={t("settings.personalization")}
          stored={t("data.personalization.stored")}
          why={t("data.personalization.why")}
        >
          <PersonalizationSettings />
        </DataItem>
        <DataItem
          id="recently-viewed"
          title={t("settings.viewed")}
          stored={t("data.viewed.stored", { max: RECENTLY_VIEWED_MAX })}
          why={t("data.viewed.why")}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <RememberViewingSwitch />
            <ClearViewedButton />
          </div>
        </DataItem>
        <DataItem
          id="interests"
          title={t("settings.interests")}
          stored={t("data.interests.stored")}
          why={t("data.interests.why")}
        >
          <InterestsForm userId={user.id} />
        </DataItem>
        <DataItem
          id="hidden-suggestions"
          title={t("settings.hidden")}
          stored={t("data.hidden.stored")}
          why={t("data.hidden.why")}
        >
          <HiddenSuggestions />
        </DataItem>
      </section>

      <DeleteHistory />

      <section aria-labelledby="data-needed" className="grid gap-4">
        <GroupHeading id="data-needed" title={t("data.needed")} hint={t("data.neededHint")} />
        <dl className="grid divide-y divide-line rounded-md border border-line bg-surface">
          {NEEDED.map((row) => (
            <div key={row.title} className="grid gap-1 p-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <dt className="font-medium text-ink">{t(row.title)}</dt>
              <dd className="grid gap-1 text-sm">
                <p className="text-ink">{t(row.stored)}</p>
                <p className="text-ink-muted">{t(row.why)}</p>
                <p className="flex flex-wrap gap-x-4">
                  {row.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="font-medium text-accent underline-offset-4 hover:underline"
                    >
                      {t(link.label)}
                    </Link>
                  ))}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-sm text-ink-muted">
        {t("data.more")}{" "}
        <Link
          href={`${routes.privacy()}#data`}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          {t("data.policy")}
        </Link>
      </p>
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
    <div className="grid gap-1">
      <h2 id={id} className="font-serif text-2xl">
        {title}
      </h2>
      <p className="text-sm text-ink-muted">{hint}</p>
    </div>
  );
}

/** One optional kind of data: what's kept, why, and its control. */
function DataItem({
  id,
  title,
  stored,
  why,
  children,
}: {
  id: string;
  title: string;
  stored: string;
  why: string;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="grid scroll-mt-24 gap-4 rounded-md border border-line bg-surface p-5 sm:grid-cols-[14rem_1fr] sm:gap-8"
    >
      <h3 id={`${id}-heading`} className="font-serif text-xl">
        {title}
      </h3>
      <div className="grid content-start gap-4">
        <dl className="grid gap-2 text-sm">
          <div>
            <dt className="font-medium text-ink">{t("data.whatWeKeep")}</dt>
            <dd className="text-ink-muted">{stored}</dd>
          </div>
          <div>
            <dt className="font-medium text-ink">{t("data.why")}</dt>
            <dd className="text-ink-muted">{why}</dd>
          </div>
        </dl>
        {children}
      </div>
    </section>
  );
}

/**
 * "Delete my history": the books the reader looked at and the "Not interested" marks, on
 * the account and in this browser. The switches, interests, orders and lists stay.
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
    onError: (error) =>
      toast({
        title: t("data.deleteFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
  });

  return (
    <section
      aria-labelledby="delete-history"
      className="grid gap-3 rounded-md border border-danger/40 p-5 sm:grid-cols-[14rem_1fr] sm:gap-8"
    >
      <h2 id="delete-history" className="font-serif text-xl text-danger">
        {t("data.deleteHistory")}
      </h2>
      <div className="grid content-start gap-3">
        <p className="text-sm text-ink-muted">{t("data.deleteHistoryInfo")}</p>
        <Button variant="danger" className="justify-self-start" onClick={() => setOpen(true)}>
          {t("data.deleteHistory")}
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("data.deleteTitle")}
        description={t("data.deleteHistoryInfo")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t("data.keep")}
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              {t("data.deleteHistory")}
            </Button>
          </>
        }
      />
    </section>
  );
}

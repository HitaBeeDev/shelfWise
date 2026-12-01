"use client";

import {
  addDays,
  berlinDate,
  GIFT_CARD_AMOUNTS_CENTS,
  GIFT_CARD_MAX_CENTS,
  GIFT_CARD_MESSAGE_MAX,
  GIFT_CARD_MIN_CENTS,
  GIFT_CARD_SCHEDULE_DAYS,
  giftCardPurchaseInputSchema,
  type GiftCardPurchaseResponse,
} from "@shelfwise/shared";
import { type ReactNode, useId, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { DemoPayment } from "@/components/shop/checkout/demo/DemoPayment";
import { GiftCardPreview } from "@/components/shop/gift-cards/GiftCardPreview";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Link, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const detailsSchema = giftCardPurchaseInputSchema.omit({ payment: true });
type Details = {
  amountCents: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  purchaserEmail: string;
  message: string;
  deliverOn: string;
};
type Errors = Partial<Record<keyof Details, string>>;

/**
 * ★ Buy a gift card (CHECKLIST 25.8): a value (or your own, €5–€250), who it's for, a
 * message, and the day the email goes out (today or up to a year ahead), then the demo
 * payment step, the same as checkout's. The receipt shows the code once.
 */
export function GiftCardShop() {
  const { user } = useUser();
  const t = useT();
  const localize = useLocalizeMessage();
  const today = berlinDate(new Date());
  const [details, setDetails] = useState<Details>({
    amountCents: 2500,
    recipientName: "",
    recipientEmail: "",
    senderName: user?.name ?? "",
    purchaserEmail: user?.email ?? "",
    message: "",
    deliverOn: today,
  });
  const [custom, setCustom] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<"details" | "payment">("details");
  const [bought, setBought] = useState<NonNullable<GiftCardPurchaseResponse["card"]> | null>(null);

  const set = <K extends keyof Details>(key: K, value: Details[K]) =>
    setDetails((d) => ({ ...d, [key]: value }));

  const toPayment = () => {
    const parsed = detailsSchema.safeParse({ ...details, message: details.message || undefined });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues)
        next[issue.path[0] as keyof Details] ??= issue.message;
      return setErrors(next);
    }
    setErrors({});
    setStep("payment");
  };

  if (bought) return <Receipt card={bought} onAnother={() => setBought(null)} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem] lg:items-start">
      {/* Beside the form on wide screens; first on phones, so the card is seen first. */}
      <div className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <GiftCardPreview
          amountCents={details.amountCents}
          recipientName={details.recipientName}
          senderName={details.senderName}
          message={details.message}
          deliverOn={details.deliverOn}
          today={today}
        />
      </div>
      <fieldset disabled={step === "payment"} className="grid gap-6 lg:col-start-1 lg:row-start-1">
        <div className="grid gap-2">
          <legend className="text-sm font-medium">{t("giftShop.value")}</legend>
          <div className="flex flex-wrap gap-2">
            {GIFT_CARD_AMOUNTS_CENTS.map((cents) => (
              <button
                key={cents}
                type="button"
                aria-pressed={details.amountCents === cents && !custom}
                onClick={() => {
                  setCustom("");
                  set("amountCents", cents);
                }}
                className={cn(
                  "h-10 rounded-sm border border-line-strong px-4 text-sm tabular-nums transition-colors",
                  "hover:bg-surface-sunken aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent",
                  "focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
                )}
              >
                {formatCents(cents)}
              </button>
            ))}
            <div className="flex items-center gap-2">
              <Input
                aria-label={t("giftShop.own")}
                inputMode="numeric"
                placeholder={t("giftShop.other")}
                value={custom}
                onChange={(e) => {
                  const euros = e.target.value.replace(/\D/g, "").slice(0, 3);
                  setCustom(euros);
                  if (euros) set("amountCents", Number(euros) * 100);
                }}
                className="w-28"
              />
            </div>
          </div>
          <p className="text-xs text-ink-muted">
            {t("giftShop.range", {
              min: formatCents(GIFT_CARD_MIN_CENTS),
              max: formatCents(GIFT_CARD_MAX_CENTS),
            })}
          </p>
          {errors.amountCents && (
            <p className="text-xs text-danger">{localize(errors.amountCents)}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("giftShop.recipientName")} error={errors.recipientName}>
            {(id) => (
              <Input
                id={id}
                value={details.recipientName}
                onChange={(e) => set("recipientName", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("giftShop.recipientEmail")} error={errors.recipientEmail}>
            {(id) => (
              <Input
                id={id}
                type="email"
                value={details.recipientEmail}
                onChange={(e) => set("recipientEmail", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("giftShop.from")} error={errors.senderName}>
            {(id) => (
              <Input
                id={id}
                value={details.senderName}
                onChange={(e) => set("senderName", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("giftShop.yourEmail")} error={errors.purchaserEmail}>
            {(id) => (
              <Input
                id={id}
                type="email"
                value={details.purchaserEmail}
                onChange={(e) => set("purchaserEmail", e.target.value)}
              />
            )}
          </Field>
          <Field
            label={t("giftShop.message", {
              count: details.message.length,
              max: GIFT_CARD_MESSAGE_MAX,
            })}
            error={errors.message}
            className="sm:col-span-2"
          >
            {(id) => (
              <Textarea
                id={id}
                rows={3}
                maxLength={GIFT_CARD_MESSAGE_MAX}
                value={details.message}
                onChange={(e) => set("message", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("giftShop.sendOn")} error={errors.deliverOn}>
            {(id) => (
              <Input
                id={id}
                type="date"
                min={today}
                max={addDays(today, GIFT_CARD_SCHEDULE_DAYS)}
                value={details.deliverOn}
                onChange={(e) => set("deliverOn", e.target.value)}
              />
            )}
          </Field>
          <p className="self-end text-xs text-ink-muted sm:pb-3">
            {details.deliverOn === today
              ? t("giftShop.now")
              : t("giftShop.later", { date: details.deliverOn })}
          </p>
        </div>
      </fieldset>

      {step === "details" ? (
        <Button size="lg" onClick={toPayment} className="justify-self-start lg:col-start-1">
          {t("giftShop.continue")}
        </Button>
      ) : (
        <section className="grid gap-4 rounded-md border border-line bg-surface p-5 lg:col-start-1">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-xl">{t("giftShop.payment")}</h2>
            <Button variant="link" size="sm" onClick={() => setStep("details")}>
              {t("giftShop.change")}
            </Button>
          </div>
          <p className="text-sm text-ink-muted">{t("giftShop.demo")}</p>
          <DemoPayment
            amountCents={details.amountCents}
            email={details.purchaserEmail}
            holderName={details.senderName}
            payVerb="buy"
            confirm={async (payment) => {
              const res = await endpoint("giftCards.purchase", {
                body: { ...details, message: details.message || undefined, payment },
              });
              if (res.status === "succeeded" && res.card) setBought(res.card);
              return res;
            }}
            onSucceeded={() => setStep("details")}
          />
        </section>
      )}
    </div>
  );
}

function Receipt({
  card,
  onAnother,
}: {
  card: NonNullable<GiftCardPurchaseResponse["card"]>;
  onAnother: () => void;
}) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <section
      aria-live="polite"
      className="grid gap-4 rounded-md border border-success/40 bg-success-soft p-6"
    >
      <h2 className="font-serif text-2xl">{t("giftShop.thanks")}</h2>
      <p className="text-sm">
        {t("giftShop.receipt", {
          amount: formatCents(card.amountCents),
          method: localize(card.paymentLabel),
          email: card.recipientEmail,
          date: card.deliverOn,
        })}
      </p>
      <div className="grid gap-1 rounded-sm border border-dashed border-line-strong bg-surface p-4">
        <p className="text-xs text-ink-muted">{t("giftShop.codeNote")}</p>
        <p className="font-mono text-2xl tracking-wider select-all">{card.code}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={onAnother}>
          {t("giftShop.another")}
        </Button>
        <Link
          href={routes.books()}
          className="self-center text-sm text-accent underline-offset-4 hover:underline"
        >
          {t("giftShop.find")}
        </Link>
      </div>
    </section>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  const localize = useLocalizeMessage();
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {error && <p className="text-xs text-danger">{localize(error)}</p>}
    </div>
  );
}

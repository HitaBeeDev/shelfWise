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
import { type FormEvent, type ReactNode, useId, useState } from "react";

import { Underlined } from "@/components/auth/auth-fields";
import { authFieldClass, authLinkClass } from "@/components/auth/auth-styles";
import { useUser } from "@/components/providers/AuthProvider";
import { DemoPayment } from "@/components/shop/checkout/demo/DemoPayment";
import { GiftCardPreview } from "@/components/shop/gift-cards/GiftCardPreview";
import { Arrow } from "@/components/shop/home/Arrow";
import { formatCents } from "@/components/shop/PriceTag";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Link, useFormat, useLocalizeMessage, useT } from "@/i18n/client";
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

/** A group's heading: "01 / CHOOSE THE AMOUNT" over a thin ink rule. */
function Step({ n, label }: { n: string; label: string }) {
  return (
    <legend className="mb-4 flex w-full items-baseline gap-2 border-t border-ink pt-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
      <span className="text-vermilion-deep tabular-nums">{n}</span>
      <span aria-hidden className="text-ink-muted">
        /
      </span>
      <span className="text-ink">{label}</span>
    </legend>
  );
}

const textareaClass =
  "min-h-[5.5rem] rounded-none border-ink/50 bg-surface/70 px-3.5 py-3 text-[0.9375rem] transition-[border-color,background-color] duration-[180ms] focus-visible:border-ink focus-visible:bg-surface focus-visible:ring-0 aria-invalid:border-vermilion-deep aria-invalid:focus-visible:ring-0";

/**
 * ★ Buy a gift card (CHECKLIST 25.8): a value (or your own, €5–€250), who it's for, a
 * message, and the day the email goes out (today or up to a year ahead), then the demo
 * payment step, the same as checkout's. The receipt shows the code once.
 *
 * Laid out as a spread: the three groups of the form on the left, the card as it will
 * arrive and the summary with the one lime button on the right, held in view while the
 * form is filled in (on a window tall enough for it). On a phone the order is value,
 * card, the personal part, the day, then the summary. The button sits beside the form
 * but belongs to it (`form=`), so Enter in a field does the same.
 */
export function GiftCardShop() {
  const { user } = useUser();
  const t = useT();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const formId = useId();
  const amountName = useId();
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
  const [rollKey, setRollKey] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<"details" | "payment">("details");
  const [bought, setBought] = useState<NonNullable<GiftCardPurchaseResponse["card"]> | null>(null);
  const locked = step === "payment";

  // A field's error goes as soon as it is changed; the rest wait for the next try.
  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails((d) => ({ ...d, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const toPayment = (event: FormEvent) => {
    event.preventDefault();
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

  if (bought)
    return (
      <Receipt
        card={bought}
        onAnother={() => {
          setBought(null);
          setStep("details");
        }}
      />
    );

  const amount = formatCents(details.amountCents);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:items-start lg:gap-12">
      <form
        id={formId}
        noValidate
        onSubmit={toPayment}
        aria-label={t("giftPage.title")}
        data-gc-form=""
        className="contents lg:grid lg:gap-8"
      >
        <fieldset className="order-1 min-w-0" aria-describedby={`${amountName}-range`}>
          <Step n="01" label={t("giftShop.step1")} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.3fr)]">
            {GIFT_CARD_AMOUNTS_CENTS.map((cents) => (
              <label key={cents} className="relative">
                <input
                  type="radio"
                  name={amountName}
                  value={cents}
                  disabled={locked}
                  checked={!custom && details.amountCents === cents}
                  onChange={() => {
                    setCustom("");
                    set("amountCents", cents);
                    setRollKey((k) => k + 1);
                  }}
                  className="peer sr-only"
                />
                <span className="flex h-12 cursor-pointer items-center justify-center border border-ink px-3 text-[0.9375rem] font-medium text-ink tabular-nums transition-[background-color,color] duration-[180ms] ease-page peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink peer-disabled:cursor-not-allowed peer-disabled:opacity-60 hover:bg-ink/[0.06] peer-checked:hover:bg-ink motion-reduce:transition-none">
                  {formatCents(cents)}
                </span>
              </label>
            ))}
            <div className="col-span-2 sm:col-span-1">
              <Underlined>
                <Input
                  aria-label={t("giftShop.own")}
                  inputMode="numeric"
                  placeholder={t("giftShop.other")}
                  disabled={locked}
                  value={custom}
                  aria-invalid={Boolean(errors.amountCents)}
                  onChange={(e) => {
                    const euros = e.target.value.replace(/\D/g, "").slice(0, 3);
                    setCustom(euros);
                    if (euros) set("amountCents", Number(euros) * 100);
                  }}
                  className={authFieldClass}
                />
              </Underlined>
            </div>
          </div>
          <p id={`${amountName}-range`} className="mt-2 text-xs text-ink-muted">
            {t("giftShop.range", {
              min: formatCents(GIFT_CARD_MIN_CENTS),
              max: formatCents(GIFT_CARD_MAX_CENTS),
            })}
          </p>
          {errors.amountCents && (
            <p role="alert" className="mt-1 text-xs font-medium text-danger">
              {localize(errors.amountCents)}
            </p>
          )}
        </fieldset>

        <fieldset className="order-3 grid min-w-0 gap-4 sm:grid-cols-2">
          <Step n="02" label={t("giftShop.step2")} />
          <Field label={t("giftShop.recipientName")} error={errors.recipientName}>
            {(props) => (
              <Input
                {...props}
                autoComplete="off"
                disabled={locked}
                value={details.recipientName}
                onChange={(e) => set("recipientName", e.target.value)}
                className={authFieldClass}
              />
            )}
          </Field>
          <Field label={t("giftShop.recipientEmail")} error={errors.recipientEmail}>
            {(props) => (
              <Input
                {...props}
                type="email"
                autoComplete="off"
                spellCheck={false}
                disabled={locked}
                value={details.recipientEmail}
                onChange={(e) => set("recipientEmail", e.target.value)}
                className={authFieldClass}
              />
            )}
          </Field>
          <Field label={t("giftShop.from")} error={errors.senderName}>
            {(props) => (
              <Input
                {...props}
                autoComplete="name"
                disabled={locked}
                value={details.senderName}
                onChange={(e) => set("senderName", e.target.value)}
                className={authFieldClass}
              />
            )}
          </Field>
          <Field label={t("giftShop.yourEmail")} error={errors.purchaserEmail}>
            {(props) => (
              <Input
                {...props}
                type="email"
                autoComplete="email"
                spellCheck={false}
                disabled={locked}
                value={details.purchaserEmail}
                onChange={(e) => set("purchaserEmail", e.target.value)}
                className={authFieldClass}
              />
            )}
          </Field>
          <Field
            label={t("giftShop.message")}
            aside={
              <span className="text-xs text-ink-muted tabular-nums">
                <span aria-hidden>
                  {details.message.length}/{GIFT_CARD_MESSAGE_MAX}
                </span>
                <span className="sr-only">
                  {t("giftShop.count", {
                    count: details.message.length,
                    max: GIFT_CARD_MESSAGE_MAX,
                  })}
                </span>
              </span>
            }
            error={errors.message}
            className="sm:col-span-2"
          >
            {(props) => (
              <Textarea
                {...props}
                rows={3}
                maxLength={GIFT_CARD_MESSAGE_MAX}
                disabled={locked}
                value={details.message}
                onChange={(e) => set("message", e.target.value)}
                className={textareaClass}
              />
            )}
          </Field>
        </fieldset>

        <fieldset className="order-4 grid min-w-0 gap-4 sm:grid-cols-2 sm:items-end">
          <Step n="03" label={t("giftShop.step3")} />
          <Field label={t("giftShop.sendOn")} error={errors.deliverOn}>
            {(props) => (
              <Input
                {...props}
                type="date"
                min={today}
                max={addDays(today, GIFT_CARD_SCHEDULE_DAYS)}
                disabled={locked}
                value={details.deliverOn}
                onChange={(e) => set("deliverOn", e.target.value)}
                className={authFieldClass}
              />
            )}
          </Field>
          <p aria-live="polite" className="text-[0.8125rem] text-ink-muted sm:pb-3.5">
            {details.deliverOn === today
              ? t("giftShop.now")
              : t("giftShop.later", { date: format.date(`${details.deliverOn}T12:00:00Z`) })}
          </p>
        </fieldset>
      </form>

      {/* The card and the summary: one sticky column on a wide, tall enough window. */}
      <div
        className={cn(
          "contents lg:grid lg:gap-6",
          !locked && "lg:sticky lg:top-24 [@media(max-height:46rem)]:lg:static",
        )}
      >
        <div data-gc-card="" className="order-2 w-full max-w-[32rem] lg:max-w-none">
          <GiftCardPreview
            amountCents={details.amountCents}
            recipientName={details.recipientName}
            senderName={details.senderName}
            message={details.message}
            deliverOn={details.deliverOn}
            today={today}
            rollKey={rollKey}
          />
        </div>
        <section
          aria-label={t("giftShop.summary")}
          data-gc-card=""
          className="order-5 grid gap-3 border-t border-ink pt-3"
        >
          <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase">
            {t("giftShop.summary")}
          </p>
          <dl className="grid gap-1.5 text-sm">
            <div className="flex justify-between gap-4 text-ink-muted">
              <dt>{t("giftShop.cardValue")}</dt>
              <dd className="tabular-nums">{amount}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 text-ink">
              <dt className="font-medium">{t("giftShop.total")}</dt>
              <dd className="text-lg font-medium tabular-nums">{amount}</dd>
            </div>
          </dl>
          {!locked ? (
            <button
              type="submit"
              form={formId}
              className="group/pay mt-1 flex h-[3.125rem] w-full items-center justify-between gap-4 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] motion-reduce:transition-none"
            >
              {t("giftShop.continue")}
              <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/pay:translate-x-1 motion-reduce:transition-none" />
            </button>
          ) : (
            <div className="mt-2 grid gap-4 border-t border-ink/20 pt-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold text-ink">{t("giftShop.payment")}</h2>
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  className={cn("text-[0.8125rem] text-ink-muted", authLinkClass)}
                >
                  {t("giftShop.change")}
                </button>
              </div>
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
            </div>
          )}
          <p className="text-xs leading-relaxed text-ink-muted">{t("giftShop.demo")}</p>
        </section>
      </div>
    </div>
  );
}

/** After paying: the thank-you, what happens next, and the code once. */
function Receipt({
  card,
  onAnother,
}: {
  card: NonNullable<GiftCardPurchaseResponse["card"]>;
  onAnother: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const localize = useLocalizeMessage();
  return (
    <section aria-live="polite" className="grid max-w-2xl gap-5 border-t-2 border-ink pt-5">
      <h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-ink">
        {t("giftShop.thanks")}
        <span className="text-vermilion">.</span>
      </h2>
      <p className="text-[0.9375rem] text-ink">
        {t("giftShop.receipt", {
          amount: formatCents(card.amountCents),
          method: localize(card.paymentLabel),
          email: card.recipientEmail,
          date: format.date(`${card.deliverOn}T12:00:00Z`),
        })}
      </p>
      <div className="grid gap-1 border border-dashed border-ink/50 bg-surface/70 p-4">
        <p className="text-xs text-ink-muted">{t("giftShop.codeNote")}</p>
        <p className="font-mono text-2xl tracking-wider text-ink select-all">{card.code}</p>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <button
          type="button"
          onClick={onAnother}
          className="h-12 border border-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-ink uppercase transition-[background-color,color] duration-[180ms] ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("giftShop.another")}
        </button>
        <Link href={routes.books()} className={cn("text-sm text-ink", authLinkClass)}>
          {t("giftShop.find")}
        </Link>
      </div>
    </section>
  );
}

/** Label (with something on its right, like a counter), the control, its error. */
function Field({
  label,
  aside,
  error,
  className,
  children,
}: {
  label: string;
  aside?: ReactNode;
  error?: string;
  className?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const id = useId();
  const localize = useLocalizeMessage();
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {aside}
      </div>
      <Underlined>
        {children({
          id,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? `${id}-error` : undefined,
        })}
      </Underlined>
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {localize(error)}
        </p>
      )}
    </div>
  );
}

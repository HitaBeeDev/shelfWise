"use client";

import {
  addDays,
  berlinDate,
  GIFT_CARD_AMOUNTS_CENTS,
  GIFT_CARD_DESIGNS,
  GIFT_CARD_MAX_CENTS,
  GIFT_CARD_MESSAGE_MAX,
  GIFT_CARD_MIN_CENTS,
  GIFT_CARD_SCHEDULE_DAYS,
  type GiftCardDesign,
  giftCardPurchaseInputSchema,
  type GiftCardPurchaseResponse,
} from "@shelfwise/shared";
import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { DemoPayment } from "@/components/shop/checkout/demo/DemoPayment";
import { Arrow } from "@/components/shop/home/Arrow";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, useFormat, useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { BalanceDialog } from "./BalanceDialog";
import { STUDIO } from "./designs";
import { GiftCardArt } from "./GiftCardPreview";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/*
 * ★ The gift studio (CHECKLIST 25.8): buying a gift card as designing one. One full-width
 * stage in the chosen design's colour, the card in the middle of it, and the purchase in
 * three steps (design and value, who it's for, when it goes) that each arrange the stage
 * their own way. One form state for all three; one card that moves between the places
 * (FLIP), never rebuilt. A black strip at the foot holds the steps and the one action.
 */

type Stage = 1 | 2 | 3;
type Details = {
  amountCents: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  purchaserEmail: string;
  message: string;
  deliverOn: string;
  design: GiftCardDesign;
};
type Errors = Partial<Record<keyof Details, string>>;

const detailsSchema = giftCardPurchaseInputSchema.omit({ payment: true });

/** What each step checks before the next one opens. */
const STAGE_FIELDS: Record<Stage, (keyof Details)[]> = {
  1: ["amountCents", "design"],
  2: ["recipientName", "recipientEmail", "senderName", "purchaserEmail", "message"],
  3: ["deliverOn"],
};

const STAGE_LABEL: Record<Stage, MessageKey> = {
  1: "giftStudio.stage1",
  2: "giftStudio.stage2",
  3: "giftStudio.stage3",
};

/**
 * The stage's three arrangements (from 1024px; below, one column: headline, card,
 * controls) and the motion between them. 1: the card large on the right at -3°, the
 * choices on the left. 2: the card up on the left at -1.5°, the fields on the right.
 * 3: the card small at the top right, straight, the delivery and the review below.
 */
const CSS = `
[data-studio] { transition: background-color 450ms ${EASE}, color 450ms ${EASE}; }
[data-st-tilt] { transition: rotate 500ms ${EASE}; }
[data-stage="1"] [data-st-tilt] { rotate: -3deg; }
[data-stage="2"] [data-st-tilt] { rotate: -1.5deg; }
@media (min-width: 1024px) {
  [data-stage] { grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: auto 1fr; }
  [data-stage="1"] .st-head { grid-area: 1 / 1 / 2 / 6; }
  [data-stage="1"] .st-ctrl { grid-area: 2 / 1 / 3 / 6; }
  [data-stage="1"] .st-card { grid-area: 1 / 7 / 3 / 13; align-self: center; justify-self: center; width: min(100%, 36rem); }
  [data-stage="2"] .st-card { grid-area: 1 / 1 / 3 / 6; align-self: start; width: min(100%, 30rem); margin-top: 0.5rem; }
  [data-stage="2"] .st-head { grid-area: 1 / 7 / 2 / 13; }
  [data-stage="2"] .st-ctrl { grid-area: 2 / 7 / 3 / 13; }
  [data-stage="3"] .st-head { grid-area: 1 / 1 / 2 / 8; align-self: end; }
  [data-stage="3"] .st-card { grid-area: 1 / 9 / 2 / 13; width: min(100%, 22rem); justify-self: end; }
  [data-stage="3"] .st-ctrl { grid-area: 2 / 1 / 3 / 13; }
}
@media (prefers-reduced-motion: no-preference) {
  [data-st-line] { animation: st-line 350ms ${EASE} backwards; animation-delay: calc(var(--k) * 50ms); }
  [data-st-rise] { animation: st-rise 250ms ${EASE} 120ms backwards; }
  [data-st-date] { animation: st-date 220ms ${EASE} backwards; }
  [data-st-settle] { animation: st-settle 600ms ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) {
  [data-studio], [data-st-tilt] { transition: none; }
}
@keyframes st-line { from { translate: 0 105%; } }
@keyframes st-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes st-date { from { opacity: 0; translate: 0 6px; } }
@keyframes st-settle { from { opacity: 0; translate: 0 16px; rotate: -4deg; } }
`;

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The fields on the stage: neutral and light on every colour, square, 48px. */
const field =
  "h-12 w-full rounded-none border border-[#171714]/45 bg-[#fbfaf5] px-3.5 text-[0.9375rem] text-[#171714] placeholder:text-[#171714]/45 transition-[border-color,box-shadow] duration-[180ms] focus-visible:border-[#171714] focus-visible:shadow-[inset_0_-2px_0_#171714] focus-visible:outline-none aria-invalid:border-[#b3301f] aria-invalid:shadow-[inset_0_-2px_0_#b3301f] disabled:opacity-60";

/** A field's error, as a small light tag so it reads on any of the stage colours. */
function ErrorTag({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="justify-self-start bg-[#fbfaf5] px-2 py-0.5 text-xs font-medium text-[#a52a1a]"
    >
      {children}
    </p>
  );
}

/** A small uppercase label over a group of choices, on the stage. */
function Legend({ children }: { children: ReactNode }) {
  return (
    <legend className="mb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
      {children}
    </legend>
  );
}

export function GiftStudio() {
  const { user } = useUser();
  const t = useT();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const uid = useId();
  const formId = `${uid}-form`;
  const fieldId = (key: keyof Details) => `${uid}-${key}`;
  const today = berlinDate(new Date());

  const [details, setDetails] = useState<Details>({
    amountCents: 2500,
    recipientName: "",
    recipientEmail: "",
    senderName: user?.name ?? "",
    purchaserEmail: user?.email ?? "",
    message: "",
    deliverOn: today,
    design: "classic",
  });
  const [custom, setCustom] = useState("");
  const [rollKey, setRollKey] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [stage, setStage] = useState<Stage>(1);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [paying, setPaying] = useState(false);
  const [bought, setBought] = useState<NonNullable<GiftCardPurchaseResponse["card"]> | null>(null);
  const [balanceOpen, setBalanceOpen] = useState(false);

  const d = STUDIO[details.design];
  const cardRef = useRef<HTMLDivElement>(null);
  const wobbleRef = useRef<HTMLDivElement>(null);
  const wobble = useRef<Animation | null>(null);
  const flipFrom = useRef<DOMRect | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails((x) => ({ ...x, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  /** The first problem among `keys`, shown and focused; true when there is none. */
  const check = (keys: (keyof Details)[]) => {
    const parsed = detailsSchema.safeParse({ ...details, message: details.message || undefined });
    const found: Errors = {};
    if (!parsed.success)
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Details;
        if (keys.includes(key)) found[key] ??= issue.message;
      }
    setErrors(found);
    const first = keys.find((k) => found[k]);
    if (first)
      document.getElementById(fieldId(first === "amountCents" ? "amountCents" : first))?.focus();
    return !first;
  };

  /** To another step: the steps before it must be complete; the card flies there. */
  const goTo = (next: Stage) => {
    if (next === stage || paying) return;
    for (let s = stage; s < next; s++) {
      if (!check(STAGE_FIELDS[s])) {
        if (s !== stage) setStage(s);
        return;
      }
    }
    if (next < stage) setErrors({});
    flipFrom.current = cardRef.current?.getBoundingClientRect() ?? null;
    moved.current = true;
    setStage(next);
  };

  // FLIP: the card is drawn in its new place, then starts from where it was (position and
  // size) and moves there, 520ms. Reduced motion: it is simply in its new place.
  useLayoutEffect(() => {
    const el = cardRef.current;
    const first = flipFrom.current;
    flipFrom.current = null;
    if (!el || !first || reduced()) return;
    const last = el.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const s = first.width / last.width;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) return;
    el.animate(
      [
        { transformOrigin: "top left", transform: `translate(${dx}px, ${dy}px) scale(${s})` },
        { transformOrigin: "top left", transform: "none" },
      ],
      { duration: 520, easing: EASE },
    );
  }, [stage]);

  // After a step change the reader asked for, focus goes to the new step's heading.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
    moved.current = false;
  }, [stage]);

  /** A new design: the card tips toward straight and back (within 3°), never queued. */
  const pickDesign = (design: GiftCardDesign) => {
    set("design", design);
    if (reduced() || !wobbleRef.current) return;
    wobble.current?.cancel();
    wobble.current = wobbleRef.current.animate(
      [{ rotate: "0deg" }, { rotate: "2.25deg" }, { rotate: "0deg" }],
      { duration: 460, easing: EASE },
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (stage < 3) return goTo((stage + 1) as Stage);
    if (!check([...STAGE_FIELDS[1], ...STAGE_FIELDS[2], ...STAGE_FIELDS[3]])) return;
    setPaying(true);
    requestAnimationFrame(() =>
      document.getElementById(`${uid}-pay`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const restart = () => {
    setBought(null);
    setPaying(false);
    setDetails((x) => ({
      ...x,
      recipientName: "",
      recipientEmail: "",
      message: "",
      deliverOn: today,
    }));
    setWhen("now");
    setStage(1);
  };

  const stageVars = {
    backgroundColor: d.stage,
    color: d.stageText,
    "--st-bg": d.stage,
    "--st-fg": d.stageText,
  } as CSSProperties;
  const deliveryLine =
    details.deliverOn === today
      ? t("giftShop.now")
      : t("giftShop.later", { date: format.date(`${details.deliverOn}T12:00:00Z`) });

  return (
    <section
      data-studio=""
      style={stageVars}
      aria-labelledby={`${uid}-title`}
      className="flex min-h-[calc(100dvh-6.25rem)] flex-col"
    >
      <style href="gift-studio" precedence="default">
        {CSS}
      </style>
      <div className="mx-auto flex w-full max-w-shell flex-1 flex-col px-6 md:px-12 xl:px-16">
        {/* The studio's masthead line: its name, the balance check, where you are. */}
        <div className="flex items-center justify-between gap-4 border-b border-current/25 py-3.5 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
          <h1 id={`${uid}-title`}>
            Shelfwise <span className="opacity-60">/</span> {t("giftStudio.kicker")}
          </h1>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setBalanceOpen(true)}
              className="tracking-[0.16em] whitespace-nowrap uppercase underline decoration-current/35 underline-offset-4 transition-[text-decoration-color] duration-[160ms] hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              {t("giftStudio.checkBalance")}
            </button>
            {!bought && (
              <span aria-hidden className="whitespace-nowrap tabular-nums">
                0{stage} / 03
              </span>
            )}
          </div>
        </div>

        {bought ? (
          <Done card={bought} details={details} onAnother={restart} />
        ) : (
          <form
            id={formId}
            noValidate
            onSubmit={submit}
            data-stage={stage}
            className="grid flex-1 content-center gap-x-10 gap-y-7 py-8 lg:gap-y-[clamp(1rem,3dvh,1.5rem)] lg:py-[clamp(1.25rem,4dvh,2.5rem)]"
          >
            {/* Each step's headline, risen out of its mask when the step opens. */}
            <div className="st-head" key={`h${stage}`}>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-[clamp(2.5rem,min(1.2rem+3.6vw,9dvh),4.75rem)] leading-[0.92] tracking-[-0.035em] outline-none"
              >
                <span className="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
                  <span
                    data-st-line=""
                    style={{ "--k": 0 } as CSSProperties}
                    className="block font-black uppercase"
                  >
                    {t(`giftStudio.s${stage}Heavy` as MessageKey)}
                  </span>
                </span>
                <span className="-mb-[0.16em] block overflow-hidden pr-[0.1em] pb-[0.16em]">
                  <em
                    data-st-line=""
                    style={{ "--k": 1 } as CSSProperties}
                    className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic"
                  >
                    {t(`giftStudio.s${stage}Italic` as MessageKey)}
                    <span className="text-vermilion">.</span>
                  </em>
                </span>
              </h2>
              <p className="sr-only" aria-live="polite">
                {t("giftStudio.progress", { n: stage })}
              </p>
            </div>

            {/* The one card: moved, never rebuilt. */}
            <div className="st-card w-full max-w-[34rem]" ref={cardRef}>
              <div data-st-tilt="">
                <div ref={wobbleRef}>
                  <GiftCardArt
                    design={details.design}
                    amountCents={details.amountCents}
                    recipientName={details.recipientName}
                    senderName={details.senderName}
                    rollKey={rollKey}
                  />
                </div>
              </div>
              {/* The note that travels with the card: under it in the email, under it here. */}
              {stage === 2 && details.message.trim() && (
                <p className="mt-5 max-w-[30rem] font-editorial text-[1.125rem] leading-snug break-words italic">
                  “{details.message.trim()}”
                </p>
              )}
            </div>

            <div className="st-ctrl min-w-0" key={`c${stage}`} data-st-rise="">
              {stage === 1 && (
                <div className="grid gap-[clamp(1.25rem,3.5dvh,1.75rem)]">
                  <fieldset>
                    <Legend>{t("giftStudio.designLegend")}</Legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {GIFT_CARD_DESIGNS.map((name) => {
                        const s = STUDIO[name];
                        return (
                          <label key={name} className="group/design grid cursor-pointer gap-1.5">
                            <input
                              type="radio"
                              name={`${uid}-design`}
                              value={name}
                              checked={details.design === name}
                              onChange={() => pickDesign(name)}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden
                              style={{ backgroundColor: s.card, color: s.text }}
                              className="relative grid aspect-[5/3] content-center px-2.5 leading-[0.9] tracking-[-0.03em] ring-1 ring-(--st-fg)/20 outline-offset-3 transition-[translate,outline-color] duration-[180ms] ease-page group-hover/design:-translate-y-0.5 peer-checked:outline-[1.5px] peer-checked:outline-(--st-fg) peer-focus-visible:outline-2 peer-focus-visible:outline-(--st-fg)"
                            >
                              <span className="text-[0.6875rem] font-black uppercase">
                                {t(s.heavy)}
                              </span>
                              <em className="font-editorial text-[0.875rem] italic">
                                {t(s.italic)}
                                <span style={{ color: s.accent }}>.</span>
                              </em>
                            </span>
                            <span className="flex items-center gap-1.5 text-xs font-medium">
                              <svg
                                aria-hidden
                                viewBox="0 0 12 12"
                                className="size-3 opacity-0 transition-opacity duration-150 group-has-checked/design:opacity-100"
                              >
                                <path
                                  d="M2 6.5 5 9.2 10 3"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.75"
                                />
                              </svg>
                              {t(s.name)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <fieldset aria-describedby={`${uid}-range`}>
                    <Legend>{t("giftShop.value")}</Legend>
                    <div className="flex flex-wrap items-stretch gap-2">
                      {GIFT_CARD_AMOUNTS_CENTS.map((cents) => (
                        <label key={cents} className="relative">
                          <input
                            type="radio"
                            name={`${uid}-amount`}
                            value={cents}
                            checked={!custom && details.amountCents === cents}
                            onChange={() => {
                              setCustom("");
                              set("amountCents", cents);
                              setRollKey((k) => k + 1);
                            }}
                            className="peer sr-only"
                          />
                          <span className="flex h-12 min-w-[5.25rem] cursor-pointer items-center justify-center border border-current px-3 text-[0.9375rem] font-medium tabular-nums transition-[background-color,color] duration-[180ms] ease-page peer-checked:bg-(--st-fg) peer-checked:text-(--st-bg) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current hover:bg-current/10 motion-reduce:transition-none">
                            {formatCents(cents)}
                          </span>
                        </label>
                      ))}
                      <input
                        id={fieldId("amountCents")}
                        aria-label={t("giftShop.own")}
                        inputMode="numeric"
                        placeholder={t("giftShop.other")}
                        value={custom}
                        aria-invalid={Boolean(errors.amountCents)}
                        aria-describedby={errors.amountCents ? `${uid}-amount-error` : undefined}
                        onChange={(e) => {
                          const euros = e.target.value.replace(/\D/g, "").slice(0, 3);
                          setCustom(euros);
                          if (euros) set("amountCents", Number(euros) * 100);
                        }}
                        className={cn(field, "w-36")}
                      />
                    </div>
                    <p id={`${uid}-range`} className="mt-2 text-xs opacity-80">
                      {t("giftShop.range", {
                        min: formatCents(GIFT_CARD_MIN_CENTS),
                        max: formatCents(GIFT_CARD_MAX_CENTS),
                      })}
                    </p>
                    {errors.amountCents && (
                      <div className="mt-2 grid">
                        <ErrorTag id={`${uid}-amount-error`}>
                          {localize(errors.amountCents)}
                        </ErrorTag>
                      </div>
                    )}
                  </fieldset>
                </div>
              )}

              {stage === 2 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id={fieldId("recipientName")}
                    label={t("giftShop.recipientName")}
                    error={errors.recipientName}
                  >
                    {(p) => (
                      <input
                        {...p}
                        autoComplete="off"
                        value={details.recipientName}
                        onChange={(e) => set("recipientName", e.target.value)}
                        className={field}
                      />
                    )}
                  </Field>
                  <Field
                    id={fieldId("recipientEmail")}
                    label={t("giftShop.recipientEmail")}
                    error={errors.recipientEmail}
                  >
                    {(p) => (
                      <input
                        {...p}
                        type="email"
                        autoComplete="off"
                        spellCheck={false}
                        value={details.recipientEmail}
                        onChange={(e) => set("recipientEmail", e.target.value)}
                        className={field}
                      />
                    )}
                  </Field>
                  <Field
                    id={fieldId("senderName")}
                    label={t("giftShop.from")}
                    error={errors.senderName}
                  >
                    {(p) => (
                      <input
                        {...p}
                        autoComplete="name"
                        value={details.senderName}
                        onChange={(e) => set("senderName", e.target.value)}
                        className={field}
                      />
                    )}
                  </Field>
                  <Field
                    id={fieldId("purchaserEmail")}
                    label={t("giftShop.yourEmail")}
                    error={errors.purchaserEmail}
                  >
                    {(p) => (
                      <input
                        {...p}
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        value={details.purchaserEmail}
                        onChange={(e) => set("purchaserEmail", e.target.value)}
                        className={field}
                      />
                    )}
                  </Field>
                  <Field
                    id={fieldId("message")}
                    label={t("giftShop.message")}
                    hint={t("giftStudio.noteHint")}
                    aside={
                      <span className="text-xs tabular-nums opacity-80">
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
                    {(p) => (
                      <textarea
                        {...p}
                        rows={3}
                        maxLength={GIFT_CARD_MESSAGE_MAX}
                        value={details.message}
                        onChange={(e) => set("message", e.target.value)}
                        className={cn(field, "h-auto min-h-[5.5rem] resize-y py-3 leading-relaxed")}
                      />
                    )}
                  </Field>
                </div>
              )}

              {stage === 3 && (
                <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  <fieldset disabled={paying} className="grid content-start gap-3">
                    <Legend>{t("giftStudio.when")}</Legend>
                    {(["now", "later"] as const).map((option) => (
                      <label
                        key={option}
                        className="group/when flex cursor-pointer items-center gap-3 border-b border-current/25 pb-3"
                      >
                        <input
                          type="radio"
                          name={`${uid}-when`}
                          value={option}
                          checked={when === option}
                          onChange={() => {
                            setWhen(option);
                            if (option === "now") set("deliverOn", today);
                            else if (details.deliverOn === today)
                              set("deliverOn", addDays(today, 1));
                          }}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="grid size-4 place-items-center border border-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current"
                        >
                          <span className="size-2 scale-0 bg-current transition-transform duration-150 group-has-checked/when:scale-100" />
                        </span>
                        <span className="text-[0.9375rem] font-medium">
                          {t(`giftStudio.${option}`)}
                        </span>
                      </label>
                    ))}
                    {when === "later" && (
                      <div data-st-date="" className="grid gap-1.5 pt-1">
                        <label htmlFor={fieldId("deliverOn")} className="text-sm font-medium">
                          {t("giftShop.sendOn")}
                        </label>
                        <input
                          id={fieldId("deliverOn")}
                          type="date"
                          min={addDays(today, 1)}
                          max={addDays(today, GIFT_CARD_SCHEDULE_DAYS)}
                          value={details.deliverOn}
                          aria-invalid={Boolean(errors.deliverOn)}
                          onChange={(e) => set("deliverOn", e.target.value || today)}
                          className={cn(field, "max-w-64")}
                        />
                        {errors.deliverOn && (
                          <ErrorTag id={`${uid}-date-error`}>{localize(errors.deliverOn)}</ErrorTag>
                        )}
                      </div>
                    )}
                    <p aria-live="polite" className="text-[0.8125rem] opacity-85">
                      {deliveryLine}
                    </p>
                  </fieldset>

                  <div className="grid content-start gap-4">
                    <Review
                      details={details}
                      deliveryLine={deliveryLine}
                      onEdit={paying ? undefined : goTo}
                    />
                    {paying && (
                      <div
                        id={`${uid}-pay`}
                        className="grid scroll-mt-28 gap-4 bg-paper p-5 text-ink"
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="text-lg font-semibold">{t("giftShop.payment")}</h3>
                          <button
                            type="button"
                            onClick={() => setPaying(false)}
                            className="text-[0.8125rem] text-ink-muted underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink"
                          >
                            {t("giftShop.change")}
                          </button>
                        </div>
                        <p className="text-xs text-ink-muted">{t("giftShop.demo")}</p>
                        <DemoPayment
                          amountCents={details.amountCents}
                          email={details.purchaserEmail}
                          holderName={details.senderName}
                          payVerb="buy"
                          confirm={async (payment) => {
                            const res = await endpoint("giftCards.purchase", {
                              body: { ...details, message: details.message || undefined, payment },
                            });
                            if (res.status === "succeeded" && res.card) {
                              setBought(res.card);
                              window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
                            }
                            return res;
                          }}
                          onSucceeded={() => setPaying(false)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      {!bought && (
        <StudioStrip
          stage={stage}
          formId={formId}
          paying={paying}
          onStep={goTo}
          onBack={() => goTo((stage - 1) as Stage)}
          total={formatCents(details.amountCents)}
        />
      )}
      <BalanceDialog open={balanceOpen} onClose={() => setBalanceOpen(false)} />
    </section>
  );
}

/**
 * ★ The studio's foot: a rich black strip with the three steps (a thin lime line under
 * the current one, sliding in 220ms), Back, and the one lime action, which says where it
 * goes next. Part of the page, not fixed: it never covers a field.
 */
function StudioStrip({
  stage,
  formId,
  paying,
  onStep,
  onBack,
  total,
}: {
  stage: Stage;
  formId: string;
  paying: boolean;
  onStep: (stage: Stage) => void;
  onBack: () => void;
  total: string;
}) {
  const t = useT();
  const action =
    stage < 3
      ? t("giftStudio.next", { step: t(STAGE_LABEL[(stage + 1) as Stage]) })
      : t("giftShop.continue");
  return (
    <div className="bg-[#171714] text-[#f3f0e7]">
      <div className="mx-auto flex w-full max-w-shell flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-2.5 md:px-12 xl:px-16">
        <nav aria-label={t("giftStudio.steps")} className="relative">
          <ol className="grid grid-cols-3">
            {([1, 2, 3] as const).map((n) => (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => onStep(n)}
                  disabled={paying}
                  aria-current={n === stage ? "step" : undefined}
                  className={cn(
                    "flex w-full items-baseline gap-2 py-2.5 pr-6 text-left text-[0.75rem] font-medium tracking-[0.12em] uppercase transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780] disabled:cursor-default",
                    n === stage ? "opacity-100" : "opacity-55 hover:opacity-90",
                  )}
                >
                  <span className="tabular-nums">0{n}</span>
                  <span className="hidden sm:inline">{t(STAGE_LABEL[n])}</span>
                </button>
              </li>
            ))}
          </ol>
          <span
            aria-hidden
            style={{ translate: `${(stage - 1) * 100}% 0` }}
            className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-[#dce780] transition-[translate] duration-[220ms] ease-page motion-reduce:transition-none"
          />
        </nav>
        <div className="flex items-center gap-4">
          <span className="text-sm tabular-nums opacity-80">{total}</span>
          {stage > 1 && !paying && (
            <button
              type="button"
              onClick={onBack}
              className="h-11 px-2 text-[0.8125rem] font-medium tracking-[0.06em] uppercase underline decoration-[#f3f0e7]/30 underline-offset-4 hover:decoration-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780]"
            >
              {t("giftStudio.back")}
            </button>
          )}
          {!paying && (
            <button
              type="submit"
              form={formId}
              className="group/next flex h-12 items-center gap-6 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780] active:scale-[0.985] active:duration-[80ms] motion-reduce:transition-none"
            >
              {action}
              <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/next:translate-x-1 motion-reduce:transition-none" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Step 3's review: everything the gift will be, each part one click from its step. */
function Review({
  details,
  deliveryLine,
  onEdit,
}: {
  details: Details;
  deliveryLine: string;
  onEdit?: (stage: Stage) => void;
}) {
  const t = useT();
  const rows: { label: MessageKey; value: ReactNode; stage?: Stage }[] = [
    { label: "giftStudio.designLegend", value: t(STUDIO[details.design].name), stage: 1 },
    { label: "giftShop.cardValue", value: formatCents(details.amountCents), stage: 1 },
    {
      label: "giftStudio.to",
      value: `${details.recipientName} · ${details.recipientEmail}`,
      stage: 2,
    },
    {
      label: "giftStudio.from",
      value: `${details.senderName} · ${details.purchaserEmail}`,
      stage: 2,
    },
    {
      label: "giftStudio.messageRow",
      value: details.message.trim() ? (
        <span className="font-editorial text-[1.0625rem] italic">“{details.message.trim()}”</span>
      ) : (
        <span className="opacity-70">{t("giftStudio.none")}</span>
      ),
      stage: 2,
    },
    { label: "giftStudio.delivery", value: deliveryLine, stage: 3 },
  ];
  return (
    <section aria-label={t("giftStudio.review")}>
      <h3 className="border-b border-current pb-2 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        {t("giftStudio.review")}
      </h3>
      <dl className="text-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-current/20 py-2.5"
          >
            <dt className="opacity-75">{t(row.label)}</dt>
            <dd className="min-w-0 break-words">{row.value}</dd>
            <dd>
              {onEdit && row.stage && row.stage !== 3 && (
                <button
                  type="button"
                  onClick={() => onEdit(row.stage!)}
                  className="text-xs underline decoration-current/35 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  {t("giftStudio.edit")}
                </button>
              )}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 pt-3">
          <dt className="font-medium">{t("giftShop.total")}</dt>
          <dd className="text-lg font-medium tabular-nums">{formatCents(details.amountCents)}</dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * After a successful payment (never before): the card settles back into the middle of
 * the stage, straight, with "IT'S ON its way.", what happens next, and the code once.
 */
function Done({
  card,
  details,
  onAnother,
}: {
  card: NonNullable<GiftCardPurchaseResponse["card"]>;
  details: Details;
  onAnother: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <div
      aria-live="polite"
      className="grid flex-1 content-center gap-x-12 gap-y-8 py-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-center"
    >
      <div data-st-settle="" className="w-full max-w-[34rem] justify-self-center lg:order-2">
        <GiftCardArt
          design={card.design}
          amountCents={card.amountCents}
          recipientName={details.recipientName}
          senderName={details.senderName}
        />
      </div>
      <div className="grid content-start gap-5">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-[clamp(2.5rem,min(1.2rem+3.6vw,9dvh),4.75rem)] leading-[0.92] tracking-[-0.035em] outline-none"
        >
          <span className="block font-black uppercase">{t("giftStudio.doneHeavy")}</span>
          <em className="block pr-[0.1em] font-editorial text-[1.1em] font-normal italic">
            {t("giftStudio.doneItalic")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        <p className="max-w-[46ch] text-[0.9375rem]">
          {t("giftShop.receipt", {
            amount: formatCents(card.amountCents),
            method: localize(card.paymentLabel),
            email: card.recipientEmail,
            date: format.date(`${card.deliverOn}T12:00:00Z`),
          })}
        </p>
        <div className="grid max-w-md gap-1 bg-paper p-4 text-ink">
          <p className="text-xs text-ink-muted">{t("giftShop.codeNote")}</p>
          <p className="font-mono text-2xl tracking-wider select-all">{card.code}</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onAnother}
            className="h-12 border border-current px-5 text-[0.8125rem] font-medium tracking-[0.06em] uppercase transition-[background-color,color] duration-[180ms] ease-page hover:bg-(--st-fg) hover:text-(--st-bg) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            {t("giftShop.another")}
          </button>
          <Link
            href={routes.books()}
            className="text-sm underline decoration-current/35 underline-offset-4 hover:decoration-current"
          >
            {t("giftShop.find")}
          </Link>
        </div>
      </div>
    </div>
  );
}

/** A label (and something on its right, like a counter), the control, a hint, its error. */
function Field({
  id,
  label,
  aside,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  aside?: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const localize = useLocalizeMessage();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="text-xs opacity-80">
          {hint}
        </p>
      )}
      {error && <ErrorTag id={`${id}-error`}>{localize(error)}</ErrorTag>}
    </div>
  );
}

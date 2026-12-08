"use client";

import {
  PROBLEM_TOPICS,
  RETURN_PHOTO_MAX_BYTES,
  SUPPORT_TOPICS,
  supportInputSchema,
  type SupportRequest,
  type SupportTopic,
} from "@shelfwise/shared";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Underlined } from "@/components/auth/auth-fields";
import { authFieldClass, authLinkClass } from "@/components/auth/auth-styles";
import { useUser } from "@/components/providers/AuthProvider";
import { Arrow } from "@/components/shop/home/Arrow";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Link, useLocalizeMessage, useRich, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { photoToDataUrl } from "@/lib/image-data-url";
import { reducedMotion } from "@/lib/motion";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** The topics an order number belongs to; for the others the field steps aside. */
const ORDER_TOPICS: readonly SupportTopic[] = [
  "ORDER_QUESTION",
  "NOT_ARRIVED",
  "WRONG_BOOK",
  "DAMAGED",
  "PAYMENT",
];
const MAX_FILES = 3;

const selectClass = cn(authFieldClass, "w-full appearance-none border pr-10");
const textareaClass =
  "min-h-[6.5rem] rounded-none border-ink/50 bg-surface/70 px-3.5 py-3 text-[0.9375rem] leading-relaxed transition-[border-color,background-color] duration-[180ms] focus-visible:border-ink focus-visible:bg-surface focus-visible:ring-0 aria-invalid:border-vermilion-deep aria-invalid:focus-visible:ring-0";

type Values = {
  topic: SupportTopic;
  orderNumber: string;
  email: string;
  name: string;
  message: string;
};
type FieldErrors = Partial<Record<keyof Values, string>>;

/**
 * ★ Contact support (CHECKLIST 25.9 "about this order" / "report a problem", 25.14): a
 * topic, the order it's about (only for the topics an order belongs to; prefilled from
 * the order page), the message, up to three photos or screenshots (shrunk in the
 * browser), and for guests an email to answer at. Square fields, one black button.
 * What's typed is checked here first, so each field says what's wrong with it.
 */
export function ContactForm({
  orderNumber,
  topic,
}: {
  orderNumber?: string;
  topic?: SupportTopic;
}) {
  const { user } = useUser();
  const id = useId();
  const t = useT();
  const rich = useRich();
  const localize = useLocalizeMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Values>({
    topic: topic ?? (orderNumber ? "ORDER_QUESTION" : "OTHER"),
    orderNumber: orderNumber ?? "",
    email: "",
    name: "",
    message: "",
  });
  const [attachments, setAttachments] = useState<{ name: string; url: string }[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<SupportRequest | null>(null);
  // The form fades out (120ms) before the confirmation rises in (260ms).
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const confirmRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  useEffect(() => {
    if (sent && !leaving) confirmRef.current?.focus();
  }, [sent, leaving]);
  const set = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };
  const withOrder = ORDER_TOPICS.includes(values.topic);

  const sendAnother = () => {
    setValues((v) => ({ ...v, message: "" }));
    setAttachments([]);
    setErrors({});
    setSent(null);
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  if (sent && !leaving) {
    return (
      <section
        aria-labelledby={`${id}-sent`}
        className="grid gap-3 border-t-2 border-ink pt-5 transition-[opacity,translate] duration-[260ms] ease-page motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
      >
        <h2
          ref={confirmRef}
          id={`${id}-sent`}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-[-0.02em] text-ink outline-none"
        >
          {t("contact.received")}
          <span className="text-vermilion">.</span>
        </h2>
        <p className="text-[0.9375rem] text-ink">
          {user ? t("contact.receivedAccount") : t("contact.receivedGuest")}
        </p>
        <p className="text-[0.8125rem] text-ink-muted">
          {rich(
            "contact.number",
            { code: <span className="font-mono" /> },
            { number: sent.number },
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          {user && (
            <Link
              // The inbox opens this request and lets it rise in.
              href={`${routes.accountSupport()}?sent=${encodeURIComponent(sent.number)}`}
              className="group/inbox flex h-[3.125rem] items-center justify-between gap-8 bg-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-paper uppercase transition-[background-color] duration-[180ms] ease-page hover:bg-ink/88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t("contact.viewMessages")}
              <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/inbox:translate-x-1 motion-reduce:transition-none" />
            </Link>
          )}
          <button
            type="button"
            onClick={sendAnother}
            className={cn("text-sm font-medium text-ink", authLinkClass)}
          >
            {t("contact.sendAnother")}
          </button>
        </div>
        <p className="text-[0.8125rem] text-ink-muted">{t("contact.demo")}</p>
      </section>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || leaving) return;
    const body = {
      topic: values.topic,
      message: values.message,
      // A number typed for an order topic and then left behind on another isn't sent.
      orderNumber: (withOrder && values.orderNumber) || undefined,
      attachments: attachments.map((a) => a.url),
      ...(user ? {} : { email: values.email, name: values.name || undefined }),
    };
    const parsed = supportInputSchema.safeParse(body);
    if (!parsed.success) {
      const found: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Values;
        if (key in values) found[key] ??= issue.message;
      }
      setErrors(found);
      const first = (["orderNumber", "name", "email", "message"] as const).find((k) => found[k]);
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const request = await endpoint("support.create", { body });
      // Shown only once the API has saved it: the form fades, then the confirmation.
      setSent(request);
      setLeaving(true);
      leaveTimer.current = setTimeout(() => setLeaving(false), reducedMotion() ? 0 : 120);
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("contact.failed"));
    } finally {
      setBusy(false);
    }
  };

  const fieldProps = (key: keyof Values) => ({
    id: `${id}-${key}`,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
  });

  return (
    <form
      noValidate
      onSubmit={(e) => void submit(e)}
      className={cn(
        "grid gap-4 transition-opacity duration-[120ms] ease-page motion-reduce:transition-none",
        leaving && "pointer-events-none opacity-0",
      )}
      aria-labelledby={`${id}-title`}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          ref={titleRef}
          id={`${id}-title`}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-[-0.02em] text-ink outline-none"
        >
          {t("contact.writeTo")}
          <span className="text-vermilion">.</span>
        </h2>
        {user && (
          <Link href={routes.accountSupport()} className={cn("text-sm text-ink", authLinkClass)}>
            {t("contact.viewYourMessages")} <span aria-hidden>→</span>
          </Link>
        )}
      </header>

      <div className="grid">
        <Field id={`${id}-topic`} label={t("contact.topic")}>
          <Underlined>
            <select
              id={`${id}-topic`}
              value={values.topic}
              onChange={(e) => set("topic", e.target.value)}
              className={selectClass}
            >
              {SUPPORT_TOPICS.map((option) => (
                <option key={option} value={option}>
                  {t(`supportTopic.${option}`)}
                </option>
              ))}
            </select>
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="pointer-events-none absolute top-1/2 right-3.5 size-3 -translate-y-1/2 text-ink"
            >
              <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </Underlined>
        </Field>

        {/* Only for the topics an order belongs to: opens to its height (220ms), and keeps
          what was typed while it's away. */}
        <div
          inert={!withOrder}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-[220ms] ease-page motion-reduce:transition-none",
            withOrder ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className={cn(
                "grid gap-2 pt-5 transition-[translate] duration-[220ms] ease-page motion-reduce:transition-none",
                withOrder ? "translate-y-0" : "-translate-y-1",
              )}
            >
              <Field id={`${id}-orderNumber`} label={t("contact.order")} error={errors.orderNumber}>
                <Underlined>
                  <Input
                    {...fieldProps("orderNumber")}
                    value={values.orderNumber}
                    placeholder="SW-2026-000123"
                    spellCheck={false}
                    onChange={(e) => set("orderNumber", e.target.value)}
                    className={cn(authFieldClass, "font-mono")}
                  />
                </Underlined>
              </Field>
              {PROBLEM_TOPICS.includes(values.topic) && values.orderNumber && user && (
                <p className="text-[0.8125rem] text-ink-muted">
                  {rich("contact.returnInstead", {
                    link: (
                      <Link
                        href={routes.accountOrderReturn(values.orderNumber)}
                        className={cn("text-ink", authLinkClass)}
                      />
                    ),
                  })}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {!user && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-name`} label={t("contact.name")} error={errors.name}>
            <Underlined>
              <Input
                {...fieldProps("name")}
                autoComplete="name"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                className={authFieldClass}
              />
            </Underlined>
          </Field>
          <Field id={`${id}-email`} label={t("contact.email")} error={errors.email}>
            <Underlined>
              <Input
                {...fieldProps("email")}
                type="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
                className={authFieldClass}
              />
            </Underlined>
          </Field>
        </div>
      )}

      <Field id={`${id}-message`} label={t("contact.message")} error={errors.message}>
        <Underlined>
          <Textarea
            {...fieldProps("message")}
            rows={3}
            maxLength={4000}
            value={values.message}
            onChange={(e) => set("message", e.target.value)}
            className={textareaClass}
          />
        </Underlined>
      </Field>

      {/* Attachments: one quiet action, the chosen files as a list, each removable. */}
      <div className="grid gap-2">
        <input
          ref={fileInput}
          id={`${id}-files`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-label={t("contact.files")}
          aria-describedby={`${id}-files-hint`}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])].slice(0, MAX_FILES - attachments.length);
            e.target.value = "";
            Promise.all(
              files.map(async (f) => ({
                name: f.name,
                url: await photoToDataUrl(f, RETURN_PHOTO_MAX_BYTES),
              })),
            )
              .then((added) => setAttachments((list) => [...list, ...added].slice(0, MAX_FILES)))
              .catch((err: unknown) =>
                setError(err instanceof Error ? localize(err.message) : t("contact.imageFailed")),
              );
          }}
        />
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <button
            type="button"
            disabled={attachments.length >= MAX_FILES}
            onClick={() => fileInput.current?.click()}
            aria-describedby={`${id}-files-hint`}
            className="group/attach inline-flex items-center gap-2 text-sm font-medium text-ink transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span
              aria-hidden
              className="grid size-5 place-items-center border border-ink text-[0.8125rem] leading-none transition-[background-color,color] duration-[160ms] group-hover/attach:bg-ink group-hover/attach:text-paper"
            >
              +
            </span>
            <span className="underline decoration-ink/25 underline-offset-4 group-hover/attach:decoration-ink">
              {t("contact.attach")}
            </span>
          </button>
          <span id={`${id}-files-hint`} className="text-xs text-ink-muted">
            {t("contact.filesHint")}
            <span className="sr-only"> · {t("contact.filesDetail")}</span>
          </span>
          <span aria-hidden className="basis-full text-[0.6875rem] text-ink-muted/80">
            {t("contact.filesDetail")}
          </span>
        </div>
        {attachments.length > 0 && (
          <ul className="grid border-t border-ink/15" aria-live="polite">
            {attachments.map((file, i) => (
              <li
                key={`${file.name}-${i}`}
                className="flex items-center justify-between gap-3 border-b border-ink/15 py-2 text-sm text-ink"
              >
                <span className="min-w-0 truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((list) => list.filter((_, j) => j !== i))}
                  aria-label={t("contact.removeFile", { name: file.name })}
                  className="grid size-8 shrink-0 place-items-center text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <svg aria-hidden viewBox="0 0 16 16" className="size-3">
                    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="border-l-2 border-vermilion bg-vermilion/[0.06] px-3 py-2 text-sm text-ink"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || leaving}
        aria-busy={busy || undefined}
        className="group/send flex h-[3.125rem] items-center justify-between gap-8 justify-self-start bg-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-paper uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-ink/88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] disabled:cursor-wait motion-reduce:transition-none"
      >
        <span aria-live="polite">{busy ? t("contact.sending") : t("contact.send")}</span>
        {busy ? (
          <span
            aria-hidden
            className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
        ) : (
          <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/send:translate-x-1 motion-reduce:transition-none" />
        )}
      </button>
    </form>
  );
}

/** A label, the control and its error, the error tied to the control. */
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const localize = useLocalizeMessage();
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {localize(error)}
        </p>
      )}
    </div>
  );
}

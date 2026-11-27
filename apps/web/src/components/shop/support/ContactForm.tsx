"use client";

import {
  PROBLEM_TOPICS,
  RETURN_PHOTO_MAX_BYTES,
  SUPPORT_TOPICS,
  type SupportRequest,
  type SupportTopic,
} from "@shelfwise/shared";
import { type ReactNode, useId, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Link, useLocalizeMessage, useRich, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { photoToDataUrl } from "@/lib/image-data-url";
import { routes } from "@/lib/routes";

/**
 * ★ Contact support (CHECKLIST 25.9 "about this order" / "report a problem", 25.14): a
 * topic, the order it's about (prefilled from the order page), the message, screenshots
 * or photos (shrunk in the browser), and for guests an email to answer at. Says when we
 * answer and how fast, and where the answer will show up.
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
  const when = { time: t("contact.responseTime"), hours: t("contact.hours") };
  const [values, setValues] = useState({
    topic: topic ?? ((orderNumber ? "ORDER_QUESTION" : "OTHER") as SupportTopic),
    orderNumber: orderNumber ?? "",
    email: "",
    name: "",
    message: "",
  });
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<SupportRequest | null>(null);
  const set = (key: keyof typeof values, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  if (sent) {
    return (
      <section
        aria-live="polite"
        className="grid gap-3 rounded-md border border-success/40 bg-success-soft p-6"
      >
        <h2 className="font-serif text-2xl">{t("contact.thanks")}</h2>
        <p className="text-sm">
          {rich(
            "contact.sent",
            { code: <span className="font-mono" /> },
            { number: sent.number, ...when },
          )}
          {user ? t("contact.inAccount") : "."}
        </p>
        {user && (
          <Link
            href={routes.accountSupport()}
            className="text-sm text-accent underline-offset-4 hover:underline"
          >
            {t("contact.seeRequests")}
          </Link>
        )}
      </section>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      setSent(
        await endpoint("support.create", {
          body: {
            topic: values.topic,
            message: values.message,
            orderNumber: values.orderNumber || undefined,
            attachments,
            ...(user ? {} : { email: values.email, name: values.name || undefined }),
          },
        }),
      );
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("contact.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5">
      <p className="rounded-sm border border-line bg-surface px-4 py-3 text-sm text-ink-muted">
        {t("contact.weAnswer", when)}
        {PROBLEM_TOPICS.includes(values.topic) &&
          values.orderNumber &&
          user &&
          rich("contact.returnInstead", {
            link: (
              <Link
                href={routes.accountOrderReturn(values.orderNumber)}
                className="text-accent underline-offset-4 hover:underline"
              />
            ),
          })}
      </p>
      <Field id={`${id}-topic`} label={t("contact.topic")}>
        <select
          id={`${id}-topic`}
          value={values.topic}
          onChange={(e) => set("topic", e.target.value)}
          className="h-10 rounded-sm border border-line-strong bg-surface px-2 text-sm"
        >
          {SUPPORT_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {t(`supportTopic.${topic}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`${id}-order`} label={t("contact.order")}>
        <Input
          id={`${id}-order`}
          value={values.orderNumber}
          placeholder="SW-2026-000123"
          onChange={(e) => set("orderNumber", e.target.value)}
          className="font-mono"
        />
      </Field>
      {!user && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-name`} label={t("contact.name")}>
            <Input
              id={`${id}-name`}
              autoComplete="name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </Field>
          <Field id={`${id}-email`} label={t("contact.email")}>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={values.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>
        </div>
      )}
      <Field id={`${id}-message`} label={t("contact.message")}>
        <Textarea
          id={`${id}-message`}
          rows={6}
          maxLength={4000}
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
        />
      </Field>
      <Field id={`${id}-files`} label={t("contact.files")}>
        <input
          id={`${id}-files`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={attachments.length >= 3}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])].slice(0, 3 - attachments.length);
            Promise.all(files.map((f) => photoToDataUrl(f, RETURN_PHOTO_MAX_BYTES)))
              .then((urls) => setAttachments([...attachments, ...urls]))
              .catch((err: unknown) =>
                setError(err instanceof Error ? localize(err.message) : t("contact.imageFailed")),
              );
          }}
          className="text-sm"
        />
      </Field>
      {attachments.length > 0 && (
        <p className="text-xs text-ink-muted">
          {t("contact.attached", { count: attachments.length })}
          <button
            type="button"
            className="text-accent underline"
            onClick={() => setAttachments([])}
          >
            {t("contact.removeAll")}
          </button>
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
      <Button size="lg" loading={busy} onClick={() => void submit()} className="justify-self-start">
        {t("contact.send")}
      </Button>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

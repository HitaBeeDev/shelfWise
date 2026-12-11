"use client";

import { SUPPORT_TOPICS, type SupportTopic } from "@shelfwise/shared";

import { Underlined } from "@/components/auth/auth-fields/Underlined";
import { useT } from "@/i18n/client/use-t";

import { selectClass } from "./contact-form.constants";
import { Field } from "./Field";

interface TopicFieldProps {
  id: string;
  topic: SupportTopic;
  onChange: (topic: string) => void;
}

export function TopicField({ id, topic, onChange }: TopicFieldProps) {
  const t = useT();
  return (
    <Field id={id} label={t("contact.topic")}>
      <Underlined>
        <select
          id={id}
          value={topic}
          onChange={(e) => onChange(e.target.value)}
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
  );
}

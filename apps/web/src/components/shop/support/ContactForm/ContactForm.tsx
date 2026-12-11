"use client";

import type { SupportTopic } from "@shelfwise/shared";
import { useId, useRef, useState } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { cn } from "@/lib/utils";

import { AttachmentPicker } from "./AttachmentPicker";
import { ORDER_TOPICS } from "./contact-form.constants";
import { ContactError } from "./ContactError";
import type { Attachment } from "./ContactForm.types";
import { ContactHeader } from "./ContactHeader";
import { GuestFields } from "./GuestFields";
import { MessageField } from "./MessageField";
import { OrderNumberField } from "./OrderNumberField";
import { SendButton } from "./SendButton";
import { SentConfirmation } from "./SentConfirmation";
import { supportBody } from "./support-body";
import { TopicField } from "./TopicField";
import { useContactSubmission } from "./use-contact-submission";
import { useContactValues } from "./use-contact-values";

export function ContactForm({
  orderNumber,
  topic,
}: {
  orderNumber?: string;
  topic?: SupportTopic;
}) {
  const { user } = useUser();
  const id = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { values, errors, set, validate, clearMessage } = useContactValues(id, orderNumber, topic);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const submission = useContactSubmission();
  const { busy, leaving, sent } = submission;

  if (sent && !leaving) {
    return (
      <SentConfirmation
        headingId={`${id}-sent`}
        sent={sent}
        onSendAnother={() => {
          clearMessage();
          setAttachments([]);
          submission.reset();
          requestAnimationFrame(() => titleRef.current?.focus());
        }}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || leaving) return;
        const body = supportBody(values, attachments, Boolean(user));
        if (validate(body)) void submission.send(body);
      }}
      className={cn(
        "grid gap-4 transition-opacity duration-[120ms] ease-page motion-reduce:transition-none",
        leaving && "pointer-events-none opacity-0",
      )}
      aria-labelledby={`${id}-title`}
    >
      <ContactHeader titleId={`${id}-title`} ref={titleRef} />
      <div className="grid">
        <TopicField id={`${id}-topic`} topic={values.topic} onChange={(v) => set("topic", v)} />
        <OrderNumberField
          formId={id}
          values={values}
          errors={errors}
          shown={ORDER_TOPICS.includes(values.topic)}
          onChange={(v) => set("orderNumber", v)}
        />
      </div>
      {!user && <GuestFields formId={id} values={values} errors={errors} onChange={set} />}
      <MessageField
        formId={id}
        value={values.message}
        errors={errors}
        onChange={(v) => set("message", v)}
      />
      <AttachmentPicker
        formId={id}
        attachments={attachments}
        onChange={setAttachments}
        onError={submission.setError}
      />
      <ContactError message={submission.error} />
      <SendButton busy={busy} disabled={busy || leaving} />
    </form>
  );
}

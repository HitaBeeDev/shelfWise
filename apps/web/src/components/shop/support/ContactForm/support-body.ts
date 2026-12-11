import { ORDER_TOPICS } from "./contact-form.constants";
import type { Attachment, Values } from "./ContactForm.types";

export function supportBody(values: Values, attachments: Attachment[], signedIn: boolean) {
  const withOrder = ORDER_TOPICS.includes(values.topic);
  return {
    topic: values.topic,
    message: values.message,
    // A number typed for an order topic and then left behind on another isn't sent.
    orderNumber: (withOrder && values.orderNumber) || undefined,
    attachments: attachments.map((a) => a.url),
    ...(signedIn ? {} : { email: values.email, name: values.name || undefined }),
  };
}

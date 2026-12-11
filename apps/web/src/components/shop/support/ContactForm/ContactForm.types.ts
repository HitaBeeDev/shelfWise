import type { SupportTopic } from "@shelfwise/shared";

export type Values = {
  topic: SupportTopic;
  orderNumber: string;
  email: string;
  name: string;
  message: string;
};

export type FieldErrors = Partial<Record<keyof Values, string>>;

export interface Attachment {
  name: string;
  url: string;
}

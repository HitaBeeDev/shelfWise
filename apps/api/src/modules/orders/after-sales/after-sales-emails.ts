import { Injectable, type OnModuleInit } from "@nestjs/common";
import {
  RETURN_STATUS_LABEL,
  type ReturnStatus,
  SUPPORT_TOPIC_LABEL,
  type SupportTopic,
  TRACKING_EVENT_LABEL,
  type TrackingEventKind,
} from "@shelfwise/shared";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs, noticeOf } from "../../../mail/email.jobs.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderCustomerNotice } from "../../../mail/templates/customer-notice.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import type { NoticeEmailJob } from "../../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../../queues/email.queue.js";
import { orderPageUrl } from "../order-emails.js";

const TRACKING_COPY: Partial<Record<TrackingEventKind, string>> = {
  OUT_FOR_DELIVERY: "Your parcel is out for delivery and should arrive today.",
  DELAYED: "Your parcel is running late. Sorry about that: it's still on its way.",
  FAILED_ATTEMPT:
    "The carrier couldn't deliver your parcel. They'll try again on the next working day.",
  DELIVERED: "Your parcel has been delivered. Happy reading!",
};

const RETURN_COPY: Partial<Record<ReturnStatus, string>> = {
  APPROVED:
    "We've accepted your return. If anything needs to go back, the return label is on your order page.",
  RECEIVED: "Your returned books have reached us.",
  REFUNDED: "We've refunded you. Depending on your bank it shows up within a few days.",
  REPLACEMENT_SENT: "A replacement is on its way to you.",
  REJECTED: "We couldn't accept this return. Reply to this email if you'd like to talk about it.",
};

/**
 * ★ The after-sales notices (CHECKLIST 25.9), composed in the worker when the job runs:
 * a parcel's tracking event, a return's new status, a support answer. Each reads its row
 * then; a notice whose subject has moved on still describes that step (the job's key).
 */
@Injectable()
export class AfterSalesEmails implements OnModuleInit {
  constructor(
    private readonly emails: EmailJobs,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emails.register(EMAIL_JOBS.customerNotice, (d) => this.compose(noticeOf(d)));
  }

  async compose(job: NoticeEmailJob): Promise<MailMessage | null> {
    const shop = this.config.env.WEB_ORIGIN[0]!;
    const idempotencyKey = `notice/${job.notice}/${job.refId}/${job.key}`;
    if (job.notice === "tracking") {
      const shipment = await this.prisma.shipment.findUnique({
        where: { id: job.refId },
        select: {
          trackingNumber: true,
          order: { select: { number: true, email: true, userId: true } },
        },
      });
      const kind = job.key.split("@")[0] as TrackingEventKind;
      if (!shipment || !TRACKING_COPY[kind]) return null;
      const email = await renderCustomerNotice({
        subject: `${TRACKING_EVENT_LABEL[kind]}: order ${shipment.order.number}`,
        heading: TRACKING_EVENT_LABEL[kind],
        paragraphs: [TRACKING_COPY[kind], `Tracking number ${shipment.trackingNumber}.`],
        action: {
          label: "Track your parcel",
          url: `${shop}/tracking/${encodeURIComponent(shipment.trackingNumber)}`,
        },
        footnote: "Demo shop: the carrier is simulated, no parcel is on its way.",
      });
      return { to: shipment.order.email, ...email, idempotencyKey };
    }
    if (job.notice === "return") {
      const ret = await this.prisma.returnRequest.findUnique({
        where: { id: job.refId },
        select: { number: true, order: { select: { number: true, email: true } } },
      });
      const status = job.key as ReturnStatus;
      if (!ret || !RETURN_COPY[status]) return null;
      const email = await renderCustomerNotice({
        subject: `Return ${ret.number}: ${RETURN_STATUS_LABEL[status].toLowerCase()}`,
        heading: `Return ${ret.number}: ${RETURN_STATUS_LABEL[status]}`,
        paragraphs: [RETURN_COPY[status]],
        action: { label: "See your order", url: orderPageUrl(shop, ret.order.number) },
        footnote: `About order ${ret.order.number}.`,
      });
      return { to: ret.order.email, ...email, idempotencyKey };
    }
    const request = await this.prisma.supportRequest.findUnique({
      where: { id: job.refId },
      select: { number: true, email: true, topic: true, answer: true, userId: true },
    });
    if (!request?.answer) return null;
    const email = await renderCustomerNotice({
      subject: `Re: ${SUPPORT_TOPIC_LABEL[request.topic as SupportTopic]} (${request.number})`,
      heading: "We've answered your message",
      paragraphs: [`About your request ${request.number}:`],
      quote: request.answer,
      action: request.userId ? { label: "Your requests", url: `${shop}/account/support` } : null,
      footnote: "Reply to this email if you have more questions.",
    });
    return { to: request.email, ...email, idempotencyKey };
  }
}

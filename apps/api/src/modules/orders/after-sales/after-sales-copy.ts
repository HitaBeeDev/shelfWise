import type { ReturnStatus, TrackingEventKind } from "@shelfwise/shared";

/** What the customer emails say at each step; steps without copy send nothing. */
export const TRACKING_COPY: Partial<Record<TrackingEventKind, string>> = {
  OUT_FOR_DELIVERY: "Your parcel is out for delivery and should arrive today.",
  DELAYED: "Your parcel is running late. Sorry about that: it's still on its way.",
  FAILED_ATTEMPT:
    "The carrier couldn't deliver your parcel. They'll try again on the next working day.",
  DELIVERED: "Your parcel has been delivered. Happy reading!",
};

export const RETURN_COPY: Partial<Record<ReturnStatus, string>> = {
  APPROVED:
    "We've accepted your return. If anything needs to go back, the return label is on your order page.",
  RECEIVED: "Your returned books have reached us.",
  REFUNDED: "We've refunded you. Depending on your bank it shows up within a few days.",
  REPLACEMENT_SENT: "A replacement is on its way to you.",
  REJECTED: "We couldn't accept this return. Reply to this email if you'd like to talk about it.",
};

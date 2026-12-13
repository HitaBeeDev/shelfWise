import { randomUUID } from "node:crypto";

import { DEMO_ACCOUNTS } from "@shelfwise/shared";

const DOMAIN = DEMO_ACCOUNTS.guest.email.slice(DEMO_ACCOUNTS.guest.email.indexOf("@"));

/** `.example` is reserved (RFC 2606), so no real inbox has one; mail to it is dropped. */
export const isDemoAddress = (email: string) => email.toLowerCase().endsWith(DOMAIN);

/** Every visitor's row needs its own unique address; they only ever see the published one. */
export const newDemoAddress = () => `visitor-${randomUUID()}${DOMAIN}`;

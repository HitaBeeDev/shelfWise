"use client";

import { createContext } from "react";

import { OrderFeedValue } from "./OrderFeedProvider.types";

export const MAX_ITEMS = 50;

export const OrderFeedContext = createContext<OrderFeedValue | null>(null);

/** Kept in sync across tabs. Off on the server and by default. */
export const soundListeners = new Set<() => void>();

"use client";

import { createContext } from "react";

import type { ToastOptions } from "./toast.types";

export const ToastContext = createContext<((options: ToastOptions) => number) | null>(null);

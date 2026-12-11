"use client";

import { useContext } from "react";

import { ToastContext } from "./toast-context";

/** `const toast = useToast(); toast({ title: "Added to cart", variant: "success" })` */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

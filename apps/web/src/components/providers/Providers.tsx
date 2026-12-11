"use client";

import type { ReactNode } from "react";

import { ToastProvider } from "@/components/ui/toast/ToastProvider";

import { AuthProvider } from "./AuthProvider";
import { CartProvider } from "./CartProvider";
import { QueryProvider } from "./QueryProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </AuthProvider>
    </QueryProvider>
  );
}

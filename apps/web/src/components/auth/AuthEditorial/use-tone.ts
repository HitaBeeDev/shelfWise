"use client";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";

import { TONES } from "./AuthEditorial.constants";

export type ToneName = keyof typeof TONES;

export function useTone(): ToneName {
  return useShopPathname().startsWith("/auth/register") ? "register" : "signin";
}

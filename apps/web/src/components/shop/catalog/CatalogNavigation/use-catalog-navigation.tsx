"use client";

import { useContext } from "react";

import { Context } from "./CatalogNavigation.constants";
import { CatalogNavigation } from "./CatalogNavigation.types";

export function useCatalogNavigation(): CatalogNavigation {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useCatalogNavigation must be used inside <CatalogNavigationProvider>");
  return ctx;
}

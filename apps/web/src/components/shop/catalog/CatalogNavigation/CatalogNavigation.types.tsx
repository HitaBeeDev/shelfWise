"use client";

export interface CatalogNavigation {
  /** Change some URL params; any change resets to page 1. */
  setParams: (changes: Record<string, string | undefined>) => void;
  isPending: boolean;
}

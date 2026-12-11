"use client";

import { variants } from "./SearchBar.constants";

export interface SearchBarProps {
  variant?: keyof typeof variants;
  defaultValue?: string;
  autoFocus?: boolean;
  className?: string;
  submitLabel?: string;
  /** Example searches offered first while the box is empty (the home page's). */
  examples?: { q: string; label: string; lang: string }[];
  /** Handles a picked example instead of navigating. */
  onExample?: (q: string) => void;
  /**
   * Only rotate while the box is idle: not focused, tab visible, no reduced motion.
   */
  rotatingPlaceholders?: readonly string[];
  /** Focus the box on mount without opening suggestions (after an example fills it). */
  focusOnMount?: boolean;
  describedBy?: string;
  /**
   * Boxes with the same key share what's typed, e.g. the catalog's masthead box and the
   * header's, of which only one is ever visible.
   */
  syncKey?: string;
}

export type Option =
  | {
      kind: "book";
      id: string;
      label: string;
      detail: string;
      href: string;
      coverId: number | null;
      coverUrl: string | null;
      genreSlug: string;
      genreName: string;
      priceCents: number;
    }
  | { kind: "author"; id: string; label: string; href: string }
  | { kind: "genre"; id: string; label: string; href: string }
  | { kind: "search"; id: string; label: string; href: string }
  | { kind: "recent"; id: string; label: string; href: string }
  | { kind: "popular"; id: string; label: string; href: string }
  | { kind: "example"; id: string; label: string; q: string; lang: string; href: string };

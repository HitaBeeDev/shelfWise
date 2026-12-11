"use client";

import { useQuery } from "@tanstack/react-query";
import { use } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import type { Pick } from "@/components/shop/home/home-data/home-data.types";
import { reasonLabel } from "@/components/shop/personal/personal-labels";
import { useLang } from "@/i18n/client/use-lang";
import { endpoint } from "@/lib/api/endpoint";
import { personalKeys } from "@/lib/query-keys/account-keys";

import { personalPicks } from "../data/personal-picks";
import type { Feature } from "./discovery.types";
import { DiscoveryFrame } from "./DiscoveryFrame";

/**
 * Where the books come from is always stated: personal picks only with consent, otherwise
 * the shop's curated ones. Every book is rendered stacked in the same cells, so the panel
 * never changes size; only the current one can be reached or read out.
 */
export function DiscoveryPanel({ curated, n }: { curated: Promise<Pick[]>; n: number }) {
  const { user } = useUser();
  const lang = useLang();
  const picks = use(curated);
  // Same query as the home page's shelves; only consented shelves come back.
  const personal = useQuery({
    queryKey: personalKeys.shelves(user?.id ?? null, ["overview"]),
    queryFn: ({ signal }) => endpoint("personal.shelves", { query: {}, signal }),
    enabled: Boolean(user),
  });

  if (personal.isPending && user) return <DiscoveryFrame n={n} source={null} />;

  const mine = personalPicks(personal.data?.shelves ?? []);
  const features: Feature[] =
    mine.length >= 3
      ? mine.map(({ book, reason }) => ({ book, line: reasonLabel(reason, lang) }))
      : picks.map(({ book, note }) => ({ book, line: note }));
  const source = mine.length >= 3 ? "personal" : "curated";

  return <DiscoveryFrame n={n} source={source} features={features} />;
}

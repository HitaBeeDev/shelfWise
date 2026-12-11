"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

import { AdminPageHeader } from "../AdminPageHeader";
import { COLLECTION_KIND_ADMIN } from "./collection-admin/collection-admin.constants";
import { dateWindow } from "./collection-admin/date-window";

export function AdminCollections() {
  const list = useQuery({
    queryKey: adminKeys.collections(),
    queryFn: ({ signal }) => endpoint("admin.collections.list", { signal }),
  });

  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Collections"
        description="Hand-picked shelves on the homepage. Each shows between its dates, in your order."
        actions={
          <Link href={routes.admin.newCollection()} className={buttonClasses()}>
            New collection
          </Link>
        }
      />
      {list.isPending ? (
        <SkeletonGroup label="Loading collections…" className="grid gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </SkeletonGroup>
      ) : list.isError ? (
        <ErrorState
          error={list.error}
          title="Couldn't load collections"
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title="No collections yet"
          description="Make a shelf of staff picks, a book club list or a seasonal theme."
        />
      ) : (
        <ul className="grid gap-3">
          {list.data.items.map((c) => (
            <li key={c.id}>
              <Link
                href={routes.admin.collection(c.id)}
                className="grid gap-1 rounded-md border border-line bg-surface p-4 transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[1fr_auto] sm:items-center"
              >
                <span className="grid gap-0.5">
                  <span className="font-medium text-ink">{c.title}</span>
                  <span className="text-xs text-ink-muted">
                    {COLLECTION_KIND_ADMIN[c.kind]} · {c.bookCount}{" "}
                    {c.bookCount === 1 ? "book" : "books"} · {dateWindow(c.startsOn, c.endsOn)}
                  </span>
                </span>
                <Badge variant={c.live ? "success" : "neutral"} className="justify-self-start">
                  {c.live ? "On the homepage" : "Not showing"}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

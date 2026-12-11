"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

import { AdminPageHeader } from "../AdminPageHeader";
import { CollectionForm } from "./CollectionForm/CollectionForm";

export function EditCollection({ id }: { id: string }) {
  const query = useQuery({
    queryKey: adminKeys.collection(id),
    queryFn: ({ signal }) => endpoint("admin.collections.get", { params: { id }, signal }),
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading the collection…" className="grid gap-6">
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-96 w-full" />
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.statusCode === 404) {
      return (
        <EmptyState
          title="Collection not found"
          description="It may have been deleted, or the link is wrong."
          action={
            <Link
              href={routes.admin.collections()}
              className={buttonClasses({ variant: "secondary" })}
            >
              All collections
            </Link>
          }
        />
      );
    }
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load this collection"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const collection = query.data;
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title={collection.title}
        description={collection.live ? "On the homepage today." : "Not on the homepage today."}
        actions={
          collection.live ? (
            <Link
              href={routes.collection(collection.slug)}
              className={buttonClasses({ variant: "secondary" })}
            >
              View in the shop
            </Link>
          ) : undefined
        }
      />
      {/* key: a saved collection resets the form to what the server stored. */}
      <CollectionForm key={collection.updatedAt} collection={collection} />
    </div>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api/endpoint";

import { ReturnCard } from "./returns/ReturnCard";
import { useUpdateReturn } from "./returns/use-update-return";

export function AdminReturns() {
  const query = useQuery({
    queryKey: ["admin", "returns"],
    queryFn: ({ signal }) => endpoint("admin.returns.list", { signal }),
  });
  const update = useUpdateReturn();

  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load returns"
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data.returns.length === 0) {
    return <EmptyState title="No open returns" description="New returns show up here." />;
  }
  return (
    <ul className="grid gap-3">
      {query.data.returns.map((r) => (
        <ReturnCard key={r.id} r={r} update={update} />
      ))}
    </ul>
  );
}

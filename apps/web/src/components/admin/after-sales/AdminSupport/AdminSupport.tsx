"use client";

import { useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api/endpoint";

import { Request } from "./Request";

export function AdminSupport() {
  const query = useQuery({
    queryKey: ["admin", "support"],
    queryFn: ({ signal }) => endpoint("admin.support.list", { signal }),
  });
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load requests"
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data.requests.length === 0) {
    return <EmptyState title="Inbox zero" description="No open support requests." />;
  }
  return (
    <ul className="grid gap-3">
      {query.data.requests.map((r) => (
        <Request key={r.id} request={r} />
      ))}
    </ul>
  );
}

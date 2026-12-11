"use client";

import { useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { ReturnFormFields } from "./return-form/ReturnFormFields";

export function ReturnForm({ number }: { number: string }) {
  const t = useT();
  const order = useQuery({
    queryKey: orderKeys.detail(number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number }, signal }),
  });

  if (order.isPending) return <Skeleton className="h-96 w-full" />;
  if (order.isError) {
    return (
      <ErrorState
        error={order.error}
        title={t("returnForm.error")}
        onRetry={() => void order.refetch()}
      />
    );
  }
  return <ReturnFormFields number={number} items={order.data.items} />;
}

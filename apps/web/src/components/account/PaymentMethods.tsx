"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { paymentKeys } from "@/lib/query-keys";

const isExpired = (month: number | null, year: number | null) => {
  if (!month || !year) return false;
  const now = new Date();
  return year * 12 + month - 1 < now.getFullYear() * 12 + now.getMonth();
};

/**
 * ★ Account → Payment methods (CHECKLIST 25.8): the cards and bank accounts saved at
 * checkout ("Save for next time"), as the provider shows them back: brand, last 4,
 * expiry. Remove any of them; the next payment step offers the rest.
 */
export function PaymentMethods() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const key = paymentKeys.methods(user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("payments.methods", { signal }),
    enabled: Boolean(user),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("payments.removeMethod", { params: { id } }),
    onSuccess: (_, id) => {
      queryClient.setQueryData(key, (old: typeof query.data) =>
        old ? { methods: old.methods.filter((m) => m.id !== id) } : old,
      );
      toast({ title: t("methods.removed") });
    },
    onError: (error) =>
      toast({
        title: t("methods.removeFailed"),
        description: error instanceof Error ? localize(error.message) : undefined,
        variant: "error",
      }),
  });

  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError) {
    return <ErrorState title={t("methods.error")} onRetry={() => void query.refetch()} />;
  }
  const { methods } = query.data;
  if (methods.length === 0) {
    return <EmptyState title={t("methods.empty")} description={t("methods.emptyHint")} />;
  }
  return (
    <ul className="grid gap-3">
      {methods.map((m) => {
        const expired = isExpired(m.expMonth, m.expYear);
        return (
          <li
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface p-4"
          >
            <div className="grid gap-0.5">
              <p className="flex items-center gap-2 font-medium text-ink">
                {m.label}
                {expired && <Badge variant="danger">{t("methods.expired")}</Badge>}
              </p>
              <p className="text-sm text-ink-muted">
                {m.holder}
                {m.expMonth && m.expYear
                  ? t("methods.expires", {
                      date: `${String(m.expMonth).padStart(2, "0")}/${m.expYear}`,
                    })
                  : t("methods.sepa")}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={remove.isPending && remove.variables === m.id}
              onClick={() => remove.mutate(m.id)}
            >
              {t("common.remove")}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

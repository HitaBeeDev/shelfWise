"use client";

import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { ApiError } from "@/lib/api-error";
import { routes } from "@/lib/routes";

interface OrderDetailFallbackProps {
  pending: boolean;
  error: unknown;
  onRetry: () => void;
}

/** Loading, an order that doesn't exist (or isn't yours), or a failed request. */
export function OrderDetailFallback({ pending, error, onRetry }: OrderDetailFallbackProps) {
  const t = useT();
  if (pending) {
    return (
      <SkeletonGroup label={t("orderDetail.loading")} className="grid gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </SkeletonGroup>
    );
  }
  if (error instanceof ApiError && error.statusCode === 404) {
    return (
      <EmptyState
        title={t("orderDetail.notFound")}
        description={t("orderDetail.notFoundHint")}
        action={
          <Link href={routes.accountOrders()} className={buttonClasses({ variant: "secondary" })}>
            {t("accountPage.orders")}
          </Link>
        }
      />
    );
  }
  return <ErrorState error={error} title={t("orderDetail.error")} onRetry={onRetry} />;
}

"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { bookKeys } from "@/lib/query-keys/catalog-keys";
import { routes } from "@/lib/routes";

import { Subscribed } from "./notify-me/Subscribed";
import { useNotifyChange } from "./notify-me/use-notify-change";

/**
 * Signed-in only: the email is verified, so asking is consent. One email, then the request
 * is gone, as the privacy policy says.
 */
export function NotifyMe({ slug, title }: { slug: string; title: string }) {
  const { user, status } = useUser();
  const pathname = useShopPathname();
  const t = useT();
  const rich = useRich();
  const key = bookKeys.notifyMe(slug, user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("books.notifyMeStatus", { params: { slug }, signal }),
    enabled: user !== null,
  });
  const change = useNotifyChange(slug, title, key);

  if (status === "loading" || (user && query.isPending)) {
    return <Skeleton aria-hidden className="h-11 w-full" />;
  }

  if (!user) {
    return (
      <p className="text-sm text-ink-muted">
        {rich("notify.signIn", {
          link: (
            <Link
              href={routes.signIn(pathname)}
              className="font-medium text-accent underline-offset-4 hover:underline"
            />
          ),
        })}
      </p>
    );
  }

  if (query.data?.subscribed) {
    return (
      <Subscribed
        email={user.email}
        busy={change.isPending}
        onCancel={() => change.mutate(false)}
      />
    );
  }

  return (
    <div className="grid gap-1.5">
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        loading={change.isPending}
        onClick={() => change.mutate(true)}
      >
        {t("notify.button")}
      </Button>
      {query.isError && <p className="text-xs text-ink-muted">{t("notify.checkFailed")}</p>}
    </div>
  );
}

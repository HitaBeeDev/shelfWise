"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useUser } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { bookKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

/**
 * "Email me when it's back" on a sold-out book (CHECKLIST 25.1; the Phase 15 job sends it).
 * Signed-in customers only, like the API: their email is verified, so asking is consent.
 * One email, then the request is gone (see the Datenschutzerklärung).
 */
export function NotifyMe({ slug, title }: { slug: string; title: string }) {
  const { user, status } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const key = bookKeys.notifyMe(slug, user?.id ?? "");

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("books.notifyMeStatus", { params: { slug }, signal }),
    enabled: user !== null,
  });

  const change = useMutation({
    mutationFn: (subscribe: boolean) =>
      endpoint(subscribe ? "books.notifyMe" : "books.cancelNotifyMe", { params: { slug } }),
    onSuccess: (_, subscribe) => {
      queryClient.setQueryData(key, { subscribed: subscribe });
      toast({
        title: subscribe ? "We'll email you when it's back" : "Okay, no email about this book",
        description: title,
        variant: "success",
      });
    },
    onError: (error) => {
      // 409: it came back while the page was open. Show the real page: it can be bought.
      if (error instanceof ApiError && error.statusCode === 409) {
        toast({ title: "It's back in stock", description: title, variant: "success" });
        router.refresh();
        return;
      }
      toast({
        title: "That didn't work",
        description: error instanceof ApiError ? error.message : "Please try again.",
        variant: "error",
      });
    },
  });

  if (status === "loading" || (user && query.isPending)) {
    return <Skeleton aria-hidden className="h-11 w-full" />;
  }

  if (!user) {
    return (
      <p className="text-sm text-ink-muted">
        <Link
          href={routes.signIn(pathname)}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          Sign in
        </Link>{" "}
        and we&apos;ll email you once when it&apos;s back in stock.
      </p>
    );
  }

  const subscribed = query.data?.subscribed ?? false;
  if (subscribed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-sm bg-success-soft px-3 py-2.5 text-sm">
        <p role="status" className="text-success">
          We&apos;ll email <span className="font-medium">{user.email}</span> once when it&apos;s
          back.
        </p>
        <button
          type="button"
          disabled={change.isPending}
          onClick={() => change.mutate(false)}
          className="rounded-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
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
        Email me when it&apos;s back
      </Button>
      {query.isError && (
        <p className="text-xs text-ink-muted">
          Couldn&apos;t check whether you already asked. Asking again is fine.
        </p>
      )}
    </div>
  );
}

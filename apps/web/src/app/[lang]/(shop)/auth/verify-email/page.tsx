import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckInbox } from "@/components/auth/CheckInbox";
import { VerifyEmailToken } from "@/components/auth/VerifyEmailToken";
import { Skeleton } from "@/components/ui/Skeleton";
import { getServerT } from "@/i18n/server";
import { safeNext } from "@/lib/safe-next";

type Props = PageProps<"/[lang]/auth/verify-email">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return {
    title: t("verify.meta"),
    // The token is in the URL: never index it, never leak it in the Referer header.
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** With `?token=` (the emailed link): confirm. Without: "check your inbox" after registering. */
async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const token = one(params.token);
  if (token) return <VerifyEmailToken token={token} />;
  return <CheckInbox next={safeNext(one(params.next), "/")} />;
}

export default function VerifyEmailPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

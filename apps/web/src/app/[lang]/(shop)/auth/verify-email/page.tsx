import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { tokenUrlMetadata } from "@/i18n/tokenUrlMetadata";

import { VerifyEmailFromSearchParams } from "./VerifyEmailFromSearchParams";

export const generateMetadata = tokenUrlMetadata("verify.meta");

export default function VerifyEmailPage({ searchParams }: PageProps<"/[lang]/auth/verify-email">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />}>
      <VerifyEmailFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

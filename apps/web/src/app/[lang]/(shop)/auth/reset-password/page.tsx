import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { tokenUrlMetadata } from "@/i18n/tokenUrlMetadata";

import { ResetPasswordFromSearchParams } from "./ResetPasswordFromSearchParams";

export const generateMetadata = tokenUrlMetadata("reset.meta");

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/[lang]/auth/reset-password">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />}>
      <ResetPasswordFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server/private-metadata";

import { ConfirmationFromSearchParams } from "./ConfirmationFromSearchParams";

export const generateMetadata = privateMetadata("confirmationPage.title");

export default function ConfirmationPage({
  searchParams,
}: PageProps<"/[lang]/checkout/confirmation">) {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-12 sm:px-6">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <ConfirmationFromSearchParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

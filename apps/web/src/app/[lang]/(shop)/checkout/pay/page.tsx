import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client/T";
import { privateMetadata } from "@/i18n/server/private-metadata";

import { RetryPaymentFromSearchParams } from "./RetryPaymentFromSearchParams";

export const generateMetadata = privateMetadata("payPage.title");

export default function PayPage({ searchParams }: PageProps<"/[lang]/checkout/pay">) {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="payPage.title" />
        </h1>
        <p className="text-ink-muted">
          <T k="payPage.lead" />
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RetryPaymentFromSearchParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

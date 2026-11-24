import type { Metadata } from "next";
import { Suspense } from "react";

import { ReturnForm } from "@/components/account/ReturnForm";
import { Skeleton } from "@/components/ui/Skeleton";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Return or report a problem",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/account/orders/[number]/return">;

async function Form({ params }: Pick<Props, "params">) {
  return <ReturnForm number={decodeURIComponent((await params).number)} />;
}

/** ★ Returns and claims (CHECKLIST 25.9). */
export default function ReturnPage({ params }: Props) {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Return or report a problem</h1>
        <p className="max-w-2xl text-ink-muted">
          Choose the books, tell us what happened, and how we should put it right. Demo shop: labels
          and refunds are simulated.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

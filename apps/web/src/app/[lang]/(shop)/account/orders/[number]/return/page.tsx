import { Suspense } from "react";

import { ReturnForm } from "@/components/account/ReturnForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.return");

type Props = PageProps<"/[lang]/account/orders/[number]/return">;

async function Form({ params }: Pick<Props, "params">) {
  return <ReturnForm number={decodeURIComponent((await params).number)} />;
}

/** ★ Returns and claims (CHECKLIST 25.9). */
export default function ReturnPage({ params }: Props) {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.return" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.return" />
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

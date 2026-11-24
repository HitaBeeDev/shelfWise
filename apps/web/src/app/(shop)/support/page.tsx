import { supportTopicSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ContactForm } from "@/components/shop/support/ContactForm";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions about an order, a delivery, a payment or your account.",
};

type Props = PageProps<"/support">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const topic = supportTopicSchema.safeParse(one(params.topic));
  return (
    <ContactForm
      orderNumber={one(params.order)?.slice(0, 20)}
      topic={topic.success ? topic.data : undefined}
    />
  );
}

/** ★ Contact support (CHECKLIST 25.9 / 25.14). */
export default function SupportPage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Contact us</h1>
        <p className="text-ink-muted">
          A question about an order, a problem with a book, or anything else: write to us.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

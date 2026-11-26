import type { Metadata } from "next";
import Link from "next/link";

import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "About this demo",
  description: "What is real and what is simulated in the Shelfwise portfolio shop.",
};

const REAL = [
  "The catalog: real books, editions, prices and stock levels from the shop's database.",
  "Smart search: every result comes from the live search service and meets your hard limits.",
  "Accounts, carts, wishlists and order history work as they would in a real shop.",
];

const SIMULATED = [
  "Payments run in Stripe test mode or a simulator. No card is ever charged.",
  "No order is ever packed or shipped, and delivery tracking is simulated.",
  "Emails go to a test inbox, not to real people.",
];

/** The demo strip's "What's simulated": short, plain, linked from every page. */
export default function DemoPage() {
  return (
    <article className="mx-auto grid w-full max-w-2xl gap-10 px-4 py-14 sm:px-6">
      <header className="grid gap-3">
        <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
          Portfolio demo
        </p>
        <h1 className="font-serif text-4xl tracking-tight">
          What&apos;s real, what&apos;s simulated
        </h1>
        <p className="text-lg text-ink-muted">
          Shelfwise is a non-commercial portfolio project built like a real bookshop. You can
          browse, search and check out, but nothing is sold.
        </p>
      </header>

      {[
        { title: "Real", items: REAL },
        { title: "Simulated", items: SIMULATED },
      ].map(({ title, items }) => (
        <section key={title} className="grid gap-3">
          <h2 className="font-serif text-2xl">{title}</h2>
          <ul className="grid list-disc gap-2 pl-5 text-ink-muted marker:text-line-strong">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-sm text-ink-muted">
        To try checkout, use the test card{" "}
        <span className="font-mono whitespace-nowrap text-ink">4242 4242 4242 4242</span> with any
        future date and CVC.{" "}
        <Link
          href={routes.books()}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          Browse the books
        </Link>
      </p>
    </article>
  );
}

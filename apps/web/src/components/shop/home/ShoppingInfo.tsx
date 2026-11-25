import { SHIPPING, SHIPPING_COUNTRIES, WITHDRAWAL_DAYS } from "@shelfwise/shared";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag";
import { routes } from "@/lib/routes";

const countries = SHIPPING_COUNTRIES.map((c) => c.name);
const countryList = `${countries.slice(0, -1).join(", ")} and ${countries.at(-1)}`;

/** What a shopper wants to know before buying, from the same constants checkout uses. */
const FACTS = [
  {
    title: "Delivery",
    body: `To ${countryList}, ${SHIPPING.STANDARD.days}. ${formatCents(SHIPPING.STANDARD.cents)}, free from ${formatCents(SHIPPING.STANDARD.freeFromCents)}.`,
    href: routes.shipping(),
    link: "Shipping and prices",
  },
  {
    title: "Fixed book prices",
    body: "New books cost the same here as in every German bookshop, by law.",
    href: routes.prices(),
    link: "How book prices work",
  },
  {
    title: "Returns",
    body: `${WITHDRAWAL_DAYS} days to change your mind, from the day your books arrive.`,
    href: routes.withdrawal(),
    link: "Returns and withdrawal",
  },
  {
    title: "Demo payments",
    body: "A portfolio shop: pay with test card 4242 4242 4242 4242. Nothing is charged or shipped.",
    href: null,
    link: null,
  },
] as const;

export function ShoppingInfo() {
  return (
    <ul className="grid gap-6 border-y border-line py-8 sm:grid-cols-2 lg:grid-cols-4">
      {FACTS.map(({ title, body, href, link }) => (
        <li key={title} className="grid content-start gap-1.5">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="text-sm text-pretty text-ink-muted">{body}</p>
          {href && (
            <Link
              href={href}
              className="justify-self-start text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {link}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

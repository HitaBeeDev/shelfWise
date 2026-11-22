import { Button, Heading, Link, Text } from "@react-email/components";

import { formatEuro } from "../format.js";
import {
  accent,
  body,
  EmailShell,
  heading,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export type WishlistAlertProps = {
  name: string;
  listName: string;
  book: { title: string; authorNames: string; priceCents: number };
  bookUrl: string;
  /** Where to turn the emails off: Account → Wishlist. */
  wishlistUrl: string;
} & ({ kind: "restock" } | { kind: "price"; fromCents: number; toCents: number });

/**
 * ★ A wishlist alert (CHECKLIST 25.6): a book on a list with emails on is back in stock,
 * or the publisher changed its price (fixed book prices: the only way it changes). Says
 * which list and how to stop.
 */
export function WishlistAlertEmail(props: WishlistAlertProps) {
  const { name, listName, book, bookUrl, wishlistUrl } = props;
  const title =
    props.kind === "restock" ? `${book.title} is back in stock` : `New price for ${book.title}`;
  return (
    <EmailShell preview={title}>
      <Heading as="h1" style={heading}>
        {title}
      </Heading>
      <Text style={body}>
        {props.kind === "restock"
          ? `Hello ${name}, ${book.title} by ${book.authorNames} from your list “${listName}” is available again, for ${formatEuro(book.priceCents)}.`
          : `Hello ${name}, the publisher changed the price of ${book.title} by ${book.authorNames} from your list “${listName}”: it was ${formatEuro(props.fromCents)}, it is now ${formatEuro(props.toCents)}. Books in Germany have one fixed price everywhere, so this is the new price in every shop.`}
      </Text>
      <Button
        href={bookUrl}
        style={{
          backgroundColor: accent,
          borderRadius: "6px",
          color: "#ffffff",
          fontSize: "15px",
          padding: "12px 20px",
          textDecoration: "none",
        }}
      >
        See the book
      </Button>
      <Text style={{ ...small, marginTop: "24px" }}>
        You get this because emails are on for your list “{listName}”.{" "}
        <Link href={wishlistUrl} style={{ color: accent }}>
          Turn them off
        </Link>{" "}
        in your account.
      </Text>
    </EmailShell>
  );
}

export function renderWishlistAlert(props: WishlistAlertProps): Promise<RenderedEmail> {
  const subject =
    props.kind === "restock"
      ? `Back in stock: ${props.book.title}`
      : `New price: ${props.book.title}`;
  return renderEmail(subject, <WishlistAlertEmail {...props} />);
}

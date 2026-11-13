import { Button, Heading, Text } from "@react-email/components";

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

export interface BackInStockProps {
  name: string;
  book: { title: string; authorNames: string; priceCents: number };
  /** The book's page in the shop. */
  bookUrl: string;
}

/**
 * ★ "It's back" (CHECKLIST 15): the one-off notice a signed-in customer asked for on a
 * sold-out book. Sent once; the subscription ends with it, so there's nothing to
 * unsubscribe from.
 */
export function BackInStockEmail({ name, book, bookUrl }: BackInStockProps) {
  return (
    <EmailShell preview={`${book.title} is back in stock`}>
      <Heading as="h1" style={heading}>
        {book.title} is back in stock
      </Heading>
      <Text style={body}>
        Hello {name}, you asked us to tell you when {book.title} by {book.authorNames} is available
        again. It is, for {formatEuro(book.priceCents)}, while copies last.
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
        This is the only email about it: your request ends with this notice.
      </Text>
    </EmailShell>
  );
}

export function renderBackInStock(props: BackInStockProps): Promise<RenderedEmail> {
  return renderEmail(`Back in stock: ${props.book.title}`, <BackInStockEmail {...props} />);
}

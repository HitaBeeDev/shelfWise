import { Heading, Link, Text } from "@react-email/components";

import {
  accent,
  body,
  EmailShell,
  heading,
  ink,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export interface LowStockBook {
  title: string;
  authorNames: string;
  isbn: string;
  stock: number;
  threshold: number;
}

export interface AdminLowStockProps {
  book: LowStockBook;
  /** The book's admin page, where stock is edited. */
  adminUrl: string;
}

const left = (stock: number) => (stock === 0 ? "sold out" : `${stock} left`);
const copies = (n: number) => (n === 1 ? "copy" : "copies");

/**
 * ★ The shop's low-stock alert (CHECKLIST 15): one per crossing of the book's threshold,
 * sent by the worker (LowStockService). The numbers are the book's as the email is
 * composed, so a restock in between shows.
 */
export function AdminLowStockEmail({ book, adminUrl }: AdminLowStockProps) {
  return (
    <EmailShell preview={`${book.title}: ${left(book.stock)} (alert at ${book.threshold})`}>
      <Heading as="h1" style={heading}>
        Low stock: {book.title}
      </Heading>
      <Text style={body}>
        Stock is now{" "}
        <strong style={{ color: ink }}>
          {book.stock === 0 ? "sold out" : `${book.stock} ${copies(book.stock)}`}
        </strong>
        . The alert for this book is set at {book.threshold} {copies(book.threshold)}.
      </Text>
      <Text style={{ ...small, marginBottom: "24px" }}>
        {book.authorNames} · ISBN {book.isbn}
      </Text>
      <Text style={body}>
        <Link href={adminUrl} style={{ color: accent }}>
          Restock in the admin
        </Link>
      </Text>
      <Text style={small}>
        You get one alert each time stock falls to the threshold; restocking above it arms the next
        one.
      </Text>
    </EmailShell>
  );
}

export function renderAdminLowStock(props: AdminLowStockProps): Promise<RenderedEmail> {
  return renderEmail(
    `Low stock: ${props.book.title} (${left(props.book.stock)})`,
    <AdminLowStockEmail {...props} />,
  );
}

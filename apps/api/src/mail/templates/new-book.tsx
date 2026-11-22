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

export interface NewBookProps {
  name: string;
  book: { title: string; authorNames: string; priceCents: number };
  /** The followed author(s) credited on it, as the reader knows them: "Sally Rooney". */
  followed: string;
  /** The book's page in the shop. */
  bookUrl: string;
  /** Where to stop: the account's list of followed authors. */
  followingUrl: string;
}

/**
 * ★ "New from an author you follow" (CHECKLIST 25.5): one email per new edition, sent
 * because the reader followed the author. Says how to stop, with a link straight to it.
 */
export function NewBookEmail({ name, book, followed, bookUrl, followingUrl }: NewBookProps) {
  return (
    <EmailShell preview={`New from ${followed}: ${book.title}`}>
      <Heading as="h1" style={heading}>
        New from {followed}
      </Heading>
      <Text style={body}>
        Hello {name}, {book.title} by {book.authorNames} is now in the shop, for{" "}
        {formatEuro(book.priceCents)}.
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
        You get this because you follow {followed}.{" "}
        <Link href={followingUrl} style={{ color: accent }}>
          Stop following
        </Link>{" "}
        any time in your account.
      </Text>
    </EmailShell>
  );
}

export function renderNewBook(props: NewBookProps): Promise<RenderedEmail> {
  return renderEmail(
    `New from ${props.followed}: ${props.book.title}`,
    <NewBookEmail {...props} />,
  );
}

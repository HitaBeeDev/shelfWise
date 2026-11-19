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

export interface SpecialOrderAnswerProps {
  name: string;
  /** What the customer asked for, as they wrote it. */
  request: { title: string; author: string | null };
  staffNote: string | null;
  /** The customer's requests page in the shop. */
  requestsUrl: string;
  /** AVAILABLE: the book in the shop; null for UNAVAILABLE. */
  book: { title: string; authorNames: string; priceCents: number; url: string } | null;
}

const button = {
  backgroundColor: accent,
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "15px",
  padding: "12px 20px",
  textDecoration: "none",
};

/**
 * ★ The answer to a special order (CHECKLIST 25.1): we got it (with a link to the book),
 * or we can't get it (with staff's reason). One email per answer.
 */
export function SpecialOrderAnswerEmail({
  name,
  request,
  staffNote,
  requestsUrl,
  book,
}: SpecialOrderAnswerProps) {
  const asked = request.author ? `${request.title} by ${request.author}` : request.title;
  return (
    <EmailShell preview={book ? `${book.title} is ready to order` : `About ${request.title}`}>
      <Heading as="h1" style={heading}>
        {book ? `We found ${book.title}` : `We can't get ${request.title}`}
      </Heading>
      {book ? (
        <Text style={body}>
          Hello {name}, you asked us to order {asked}. It&apos;s in the shop now: {book.title} by{" "}
          {book.authorNames}, {formatEuro(book.priceCents)}.
        </Text>
      ) : (
        <Text style={body}>
          Hello {name}, you asked us to order {asked}. We&apos;re sorry: we couldn&apos;t find a way
          to get it.
        </Text>
      )}
      {staffNote && <Text style={body}>From the shop: {staffNote}</Text>}
      {book ? (
        <Button href={book.url} style={button}>
          See the book
        </Button>
      ) : (
        <Button href={requestsUrl} style={button}>
          Your requests
        </Button>
      )}
      <Text style={{ ...small, marginTop: "24px" }}>
        You get this because you sent a special-order request. Remove it on your requests page
        whenever you like.
      </Text>
    </EmailShell>
  );
}

export function renderSpecialOrderAnswer(props: SpecialOrderAnswerProps): Promise<RenderedEmail> {
  const subject = props.book
    ? `Ready to order: ${props.book.title}`
    : `Your special order: ${props.request.title}`;
  return renderEmail(subject, <SpecialOrderAnswerEmail {...props} />);
}

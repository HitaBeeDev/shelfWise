import { Button, Heading, Section, Text } from "@react-email/components";

import { formatEuro } from "../format.js";
import {
  accent,
  body,
  EmailShell,
  heading,
  line,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export interface GiftCardEmailProps {
  recipientName: string;
  senderName: string;
  message: string | null;
  amountCents: number;
  /** The raw code: only ever in this email (the database keeps its hash). */
  code: string;
  /** `YYYY-MM-DD`. */
  expiresOn: string;
  shopUrl: string;
}

const codeBox = {
  border: `1px dashed ${line}`,
  borderRadius: "8px",
  padding: "16px",
  margin: "8px 0 20px",
  textAlign: "center" as const,
};

const button = {
  backgroundColor: accent,
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "15px",
  padding: "12px 20px",
  textDecoration: "none",
};

/** ★ A gift card for its recipient (CHECKLIST 25.8), sent on the day the buyer chose. */
export function GiftCardEmail(props: GiftCardEmailProps) {
  const amount = formatEuro(props.amountCents);
  return (
    <EmailShell preview={`${props.senderName} sent you a ${amount} Shelfwise gift card`}>
      <Heading as="h1" style={heading}>
        A {amount} gift card for you
      </Heading>
      <Text style={body}>
        Hello {props.recipientName}, {props.senderName} sent you a Shelfwise gift card.
      </Text>
      {props.message && <Text style={{ ...body, fontStyle: "italic" }}>“{props.message}”</Text>}
      <Section style={codeBox}>
        <Text style={small}>Your code</Text>
        <Text style={{ ...body, fontFamily: "monospace", fontSize: "22px", margin: "4px 0 0" }}>
          {props.code}
        </Text>
      </Section>
      <Text style={body}>
        Enter it at checkout, or add it to your account to use it as store credit. Whatever you
        don&apos;t spend stays on the card until {props.expiresOn}.
      </Text>
      <Button href={props.shopUrl} style={button}>
        Find a book
      </Button>
      <Text style={{ ...small, marginTop: "24px" }}>
        Shelfwise is a portfolio demo: this gift card has no cash value.
      </Text>
    </EmailShell>
  );
}

export function renderGiftCard(props: GiftCardEmailProps): Promise<RenderedEmail> {
  return renderEmail(
    `${props.senderName} sent you a ${formatEuro(props.amountCents)} gift card`,
    <GiftCardEmail {...props} />,
  );
}

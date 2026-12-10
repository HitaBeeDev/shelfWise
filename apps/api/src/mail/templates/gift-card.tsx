import { Button, Heading, Section, Text } from "@react-email/components";
import type { GiftCardDesign } from "@shelfwise/shared";

import { formatEuro } from "../format.js";
import { GiftCardArt } from "./gift-card-art.js";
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
  design: GiftCardDesign;
  amountCents: number;
  /** Only ever in this email; the database keeps a hash. */
  code: string;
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
      <GiftCardArt
        design={props.design}
        recipientName={props.recipientName}
        senderName={props.senderName}
        amount={amount}
      />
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

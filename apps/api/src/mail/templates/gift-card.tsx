import { Button, Column, Heading, Row, Section, Text } from "@react-email/components";
import { GIFT_CARD_DESIGN_STYLE, type GiftCardDesign } from "@shelfwise/shared";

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
  /** The design chosen in the gift studio: the card below is drawn in it. */
  design: GiftCardDesign;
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

const sans = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";

/**
 * The card itself, as the shop's gift studio drew it: the design's colour, the wordmark
 * and "GIFT CARD", the two-line headline (heavy sans, italic serif, the accent stop), a
 * rule, then who it's for and from and the value. Tables and inline styles only, so it
 * holds together in mail clients; the web fonts fall back to Helvetica and Georgia.
 */
function GiftCardArt({
  design,
  recipientName,
  senderName,
  amount,
}: {
  design: GiftCardDesign;
  recipientName: string;
  senderName: string;
  amount: string;
}) {
  const s = GIFT_CARD_DESIGN_STYLE[design];
  // The wordmark's stop is vermilion, except on the vermilion card.
  const dot = design === "bold" ? s.text : "#dc412c";
  const text = { color: s.text, margin: 0 };
  return (
    <Section style={{ backgroundColor: s.card, padding: "26px 28px 22px", margin: "8px 0 24px" }}>
      <Row>
        <Column>
          <Text
            style={{
              ...text,
              fontFamily: sans,
              fontSize: "22px",
              fontWeight: 900,
              letterSpacing: "-0.05em",
            }}
          >
            shelf
            <span
              style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 400, letterSpacing: 0 }}
            >
              wise
            </span>
            <span style={{ color: dot }}>.</span>
          </Text>
        </Column>
        <Column align="right">
          <Text
            style={{
              ...text,
              fontFamily: sans,
              fontSize: "10px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
            }}
          >
            Gift card
          </Text>
        </Column>
      </Row>
      <Text
        style={{
          ...text,
          fontFamily: sans,
          fontSize: "34px",
          lineHeight: "34px",
          fontWeight: 900,
          letterSpacing: "-0.03em",
          textTransform: "uppercase",
          marginTop: "26px",
        }}
      >
        {s.headline[0]}
      </Text>
      <Text
        style={{
          ...text,
          fontFamily: serif,
          fontSize: "38px",
          lineHeight: "42px",
          fontStyle: "italic",
        }}
      >
        {s.headline[1]}
        <span style={{ color: s.accent }}>.</span>
      </Text>
      <Section style={{ borderTop: `1px solid ${s.text}`, marginTop: "18px", paddingTop: "12px" }}>
        <Row>
          <Column>
            <Text style={{ ...text, fontFamily: sans, fontSize: "14px", lineHeight: "20px" }}>
              For {recipientName}
            </Text>
            <Text style={{ ...text, fontFamily: sans, fontSize: "14px", lineHeight: "20px" }}>
              From {senderName}
            </Text>
          </Column>
          <Column align="right" style={{ verticalAlign: "bottom" }}>
            <Text style={{ ...text, fontFamily: sans, fontSize: "26px", fontWeight: 500 }}>
              {amount}
            </Text>
          </Column>
        </Row>
      </Section>
    </Section>
  );
}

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

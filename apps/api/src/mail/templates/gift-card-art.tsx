import { Column, Row, Section, Text } from "@react-email/components";
import { GIFT_CARD_DESIGN_STYLE, type GiftCardDesign } from "@shelfwise/shared";

import { GiftCardWordmark, sans, serif } from "./gift-card-wordmark.js";

/**
 * Tables and inline styles only, so it holds together in mail clients.
 */
export function GiftCardArt({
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
      <GiftCardWordmark color={s.text} dot={dot} />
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

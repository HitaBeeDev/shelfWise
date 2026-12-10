import { Column, Row, Text } from "@react-email/components";

export function GiftCardWordmark({ color, dot }: { color: string; dot: string }) {
  const text = { color, margin: 0 };
  return (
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
  );
}

export const sans = "'Helvetica Neue', Helvetica, Arial, sans-serif";
export const serif = "Georgia, 'Times New Roman', serif";

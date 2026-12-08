import { Body, Container, Head, Html, Preview, Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { Order } from "@shelfwise/shared";
import type { ReactElement, ReactNode } from "react";

/*
 * Styles are inline because email clients ignore stylesheets.
 */
export const ink = "#1f1d1a";
export const muted = "#6b665e";
export const line = "#e4e0d8";
export const accent = "#8a3b12";

export const small = { color: muted, fontSize: "13px", lineHeight: "20px", margin: 0 };
export const body = { color: ink, fontSize: "15px", lineHeight: "24px", margin: "0 0 16px" };
export const amount = { color: ink, fontSize: "15px", margin: 0, textAlign: "right" as const };
export const heading = { color: ink, fontSize: "26px", margin: "8px 0 16px" };

const page = { backgroundColor: "#f7f5f0", fontFamily: "Georgia, 'Times New Roman', serif" };
const card = {
  backgroundColor: "#ffffff",
  border: `1px solid ${line}`,
  borderRadius: "8px",
  margin: "24px auto",
  maxWidth: "560px",
  padding: "32px",
};

export const FORMAT_LABEL = { PAPERBACK: "Paperback", HARDCOVER: "Hardcover" } as const;

/** `preview` is the inbox's one-line preview. */
export function EmailShell({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={page}>
        <Container style={card}>
          <Text style={{ ...small, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Shelfwise
          </Text>
          {children}
        </Container>
      </Body>
    </Html>
  );
}

export function AddressLines({ address }: { address: Order["shippingAddress"] }) {
  return (
    <>
      {address.fullName}
      <br />
      {address.line1}
      {address.line2 ? (
        <>
          <br />
          {address.line2}
        </>
      ) : null}
      <br />
      {address.postalCode} {address.city}
      <br />
      {address.country}
    </>
  );
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export async function renderEmail(subject: string, element: ReactElement): Promise<RenderedEmail> {
  return {
    subject,
    html: await render(element),
    text: await render(element, { plainText: true }),
  };
}

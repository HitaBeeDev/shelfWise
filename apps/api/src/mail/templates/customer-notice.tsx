import { Button, Heading, Text } from "@react-email/components";

import {
  accent,
  body,
  EmailShell,
  heading,
  type RenderedEmail,
  renderEmail,
  small,
} from "./parts.js";

export interface CustomerNoticeProps {
  subject: string;
  heading: string;
  paragraphs: string[];
  quote?: string | null;
  action?: { label: string; url: string } | null;
  footnote: string;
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
 * One plain layout for service notices (parcel updates, returns, support answers), so each
 * is just a few lines of copy in the module that sends it.
 */
export function CustomerNoticeEmail(props: CustomerNoticeProps) {
  return (
    <EmailShell preview={props.paragraphs[0] ?? props.heading}>
      <Heading as="h1" style={heading}>
        {props.heading}
      </Heading>
      {props.paragraphs.map((p, i) => (
        <Text key={i} style={body}>
          {p}
        </Text>
      ))}
      {props.quote && (
        <Text style={{ ...body, borderLeft: "3px solid #e4e0d8", paddingLeft: "12px" }}>
          {props.quote}
        </Text>
      )}
      {props.action && (
        <Button href={props.action.url} style={button}>
          {props.action.label}
        </Button>
      )}
      <Text style={{ ...small, marginTop: "24px" }}>{props.footnote}</Text>
    </EmailShell>
  );
}

export function renderCustomerNotice(props: CustomerNoticeProps): Promise<RenderedEmail> {
  return renderEmail(props.subject, <CustomerNoticeEmail {...props} />);
}

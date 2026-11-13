import { Button, Heading, Text } from "@react-email/components";
import { EMAIL_VERIFICATION_TTL_HOURS, PASSWORD_RESET_TTL_MINUTES } from "@shelfwise/shared";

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

export interface AccountEmailProps {
  name: string;
  /** The link with the one-time token (the web page reads `?token=`). */
  url: string;
}

const button = {
  backgroundColor: accent,
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "15px",
  padding: "12px 20px",
  textDecoration: "none",
};

/** The link as text too: some clients strip buttons, and people copy links. */
function LinkAsText({ url }: { url: string }) {
  return (
    <Text style={{ ...small, marginTop: "16px", wordBreak: "break-all" }}>
      Or paste this into your browser: {url}
    </Text>
  );
}

/** ★ Confirm the email address (CHECKLIST 15 / 10.1), after registering or "resend". */
export function VerifyEmailEmail({ name, url }: AccountEmailProps) {
  return (
    <EmailShell preview="Confirm your email address for Shelfwise">
      <Heading as="h1" style={heading}>
        Confirm your email address
      </Heading>
      <Text style={body}>
        Hello {name}, please confirm that this address is yours. Orders you placed as a guest with
        it then appear in your account.
      </Text>
      <Button href={url} style={button}>
        Confirm email address
      </Button>
      <LinkAsText url={url} />
      <Text style={{ ...small, marginTop: "16px" }}>
        The link works for {EMAIL_VERIFICATION_TTL_HOURS} hours. Didn&apos;t create a Shelfwise
        account? Then ignore this email.
      </Text>
    </EmailShell>
  );
}

/** ★ Set a new password (CHECKLIST 15 / 10.1), after "forgot password". */
export function PasswordResetEmail({ name, url }: AccountEmailProps) {
  return (
    <EmailShell preview="Reset your Shelfwise password">
      <Heading as="h1" style={heading}>
        Reset your password
      </Heading>
      <Text style={body}>
        Hello {name}, someone (hopefully you) asked to reset the password of this Shelfwise account.
      </Text>
      <Button href={url} style={button}>
        Choose a new password
      </Button>
      <LinkAsText url={url} />
      <Text style={{ ...small, marginTop: "16px" }}>
        The link works for {PASSWORD_RESET_TTL_MINUTES} minutes, once. Setting a new password signs
        you out everywhere. <strong style={{ color: ink }}>Didn&apos;t ask for this?</strong> Ignore
        this email: your password stays as it is.
      </Text>
    </EmailShell>
  );
}

export function renderVerifyEmail(props: AccountEmailProps): Promise<RenderedEmail> {
  return renderEmail("Confirm your email address", <VerifyEmailEmail {...props} />);
}

export function renderPasswordReset(props: AccountEmailProps): Promise<RenderedEmail> {
  return renderEmail("Reset your Shelfwise password", <PasswordResetEmail {...props} />);
}

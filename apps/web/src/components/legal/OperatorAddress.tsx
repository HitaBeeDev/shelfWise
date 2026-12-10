import type { readImpressum } from "@/content/impressum";

interface OperatorAddressProps {
  impressum: ReturnType<typeof readImpressum>;
  country: string;
  emailLabel: string;
}

export function OperatorAddress({ impressum, country, emailLabel }: OperatorAddressProps) {
  if (!impressum.ok) {
    return (
      <p lang="en" className="text-ink-muted">
        Not configured: set {impressum.missing.join(", ")} in apps/web/.env.local and Vercel.
      </p>
    );
  }
  const { name, street, postalCity, email } = impressum.details;
  return (
    <address className="not-italic">
      {name}
      <br />
      {street && (
        <>
          {street}
          <br />
        </>
      )}
      {postalCity}
      <br />
      {country}
      <br />
      {emailLabel}{" "}
      <a href={`mailto:${email}`} className="underline underline-offset-4">
        {email}
      </a>
    </address>
  );
}

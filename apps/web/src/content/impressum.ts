/**
 * Operator details for the Impressum (§ 5 DDG). Real personal data, so they come from the
 * environment (server-only: never in the client bundle) instead of the repository.
 * Set IMPRESSUM_* in apps/web/.env.local and in Vercel.
 */
export interface ImpressumDetails {
  name: string;
  street: string;
  postalCity: string;
  email: string;
}

const KEYS = {
  name: "IMPRESSUM_NAME",
  street: "IMPRESSUM_STREET",
  postalCity: "IMPRESSUM_POSTAL_CITY",
  email: "IMPRESSUM_EMAIL",
} as const;

export function readImpressum():
  { ok: true; details: ImpressumDetails } | { ok: false; missing: string[] } {
  const values = Object.fromEntries(
    Object.entries(KEYS).map(([field, env]) => [field, process.env[env]?.trim() ?? ""]),
  ) as Record<keyof ImpressumDetails, string>;
  const missing = Object.entries(KEYS)
    .filter(([field]) => !values[field as keyof ImpressumDetails])
    .map(([, env]) => env);

  if (missing.length > 0) {
    // A live shop without a complete Impressum is a legal problem: refuse to ship one.
    if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
      throw new Error(`Impressum is incomplete. Set: ${missing.join(", ")}`);
    }
    return { ok: false, missing };
  }
  return { ok: true, details: values };
}

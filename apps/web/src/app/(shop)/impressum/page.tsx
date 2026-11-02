import type { Metadata } from "next";
import Link from "next/link";

import { readImpressum } from "@/content/impressum";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Impressum",
  description: "Legal notice (Impressum) for Shelfwise.",
};

/**
 * Impressum (legal notice), German as German sites usually keep it, with a short English
 * note. Content is static; the operator's details come from the environment.
 */
export default function ImpressumPage() {
  const impressum = readImpressum();

  return (
    <article className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Impressum</h1>
        <p className="text-ink-muted">
          Legal notice. Shelfwise is a non-commercial portfolio project: a demo shop with test
          payments, no real orders are shipped.
        </p>
      </header>

      {impressum.ok ? (
        <div lang="de" className="grid gap-8">
          <section aria-labelledby="angaben" className="grid gap-2">
            <h2 id="angaben" className="font-serif text-xl">
              Angaben gemäß § 5 DDG
            </h2>
            <address className="leading-relaxed text-ink not-italic">
              {impressum.details.name}
              <br />
              {impressum.details.street}
              <br />
              {impressum.details.postalCity}
              <br />
              Deutschland
            </address>
          </section>

          <section aria-labelledby="kontakt" className="grid gap-2">
            <h2 id="kontakt" className="font-serif text-xl">
              Kontakt
            </h2>
            <p>
              E-Mail:{" "}
              <a
                href={`mailto:${impressum.details.email}`}
                className="text-accent underline underline-offset-4"
              >
                {impressum.details.email}
              </a>
            </p>
          </section>

          <section aria-labelledby="verantwortlich" className="grid gap-2">
            <h2 id="verantwortlich" className="font-serif text-xl">
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
            </h2>
            <p>{impressum.details.name} (Anschrift wie oben)</p>
          </section>

          <section aria-labelledby="hinweis" className="grid gap-2">
            <h2 id="hinweis" className="font-serif text-xl">
              Hinweis
            </h2>
            <p className="text-ink-muted">
              Diese Website ist ein Demo-Shop für ein Portfolio. Es werden keine Waren verkauft oder
              versendet; Zahlungen laufen ausschließlich im Stripe-Testmodus.
            </p>
          </section>
        </div>
      ) : (
        <div
          role="note"
          className="grid gap-2 rounded-md border border-warning/40 bg-warning-soft p-5 text-sm text-ink"
        >
          <p className="font-medium">The operator details are not configured yet.</p>
          <p className="text-ink-muted">
            Set{" "}
            {impressum.missing.map((key) => (
              <code key={key} className="mx-0.5 font-mono">
                {key}
              </code>
            ))}{" "}
            in <code className="font-mono">apps/web/.env.local</code> (and in Vercel). A production
            deploy refuses to build without them.
          </p>
        </div>
      )}

      <p className="text-sm text-ink-muted">
        How we handle your data:{" "}
        <Link href={routes.privacy()} className="text-accent underline underline-offset-4">
          Datenschutzerklärung
        </Link>
        .
      </p>
    </article>
  );
}

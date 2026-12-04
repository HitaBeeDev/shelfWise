import type { Metadata } from "next";

import { readImpressum } from "@/content/impressum";
import { Link, RichT, T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/impressum">): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata("/impressum", await getLang(params), {
    title: "Impressum",
    description: t("impressum.description"),
  });
}

/**
 * Impressum (legal notice), German as German sites usually keep it, with a short English
 * note. Content is static; the operator's details come from the environment.
 */
export default function ImpressumPage() {
  const impressum = readImpressum();

  return (
    <article className="mx-auto grid w-full max-w-prose gap-8 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Impressum</h1>
        <p className="text-ink-muted">
          <T k="impressum.lead" />
        </p>
      </header>

      {impressum.ok ? (
        <div lang="de" className="grid gap-8">
          <section aria-labelledby="angaben" className="grid gap-2">
            <h2 id="angaben" className="font-serif text-xl">
              Angaben gemäß § 5 DDG und § 18 Abs. 1 MStV
            </h2>
            <address className="leading-relaxed text-ink not-italic">
              {impressum.details.name}
              <br />
              {impressum.details.street}
              <br />
              {impressum.details.postalCity}
              <br />
              Deutschland
              <br />
              E-Mail:{" "}
              <a
                href={`mailto:${impressum.details.email}`}
                className="text-accent underline underline-offset-4"
              >
                {impressum.details.email}
              </a>
            </address>
          </section>

          <p className="text-ink-muted">
            Diese Website ist ein nicht kommerzielles Portfolio-Projekt. Es werden keine
            Kaufverträge geschlossen, keine Zahlungen abgewickelt und keine Waren geliefert.
          </p>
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
        <RichT
          k="impressum.data"
          tags={{
            link: (
              <Link href={routes.privacy()} className="text-accent underline underline-offset-4" />
            ),
          }}
        />
      </p>
    </article>
  );
}

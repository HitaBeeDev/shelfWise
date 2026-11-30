import type { Metadata } from "next";

import { Link, RichT, T } from "@/i18n/client";
import { getLang, getServerT, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({ params }: PageProps<"/[lang]/demo">): Promise<Metadata> {
  const t = await getServerT(params);
  return {
    title: t("demoPage.meta"),
    description: t("demoPage.description"),
    alternates: localeAlternates(routes.demo(), await getLang(params)),
  };
}

const SECTIONS = [
  { title: "demoPage.real", items: ["demoPage.real1", "demoPage.real2", "demoPage.real3"] },
  { title: "demoPage.simulated", items: ["demoPage.sim1", "demoPage.sim2", "demoPage.sim3"] },
] as const;

/** The demo strip's "What's simulated": short, plain, linked from every page. */
export default function DemoPage() {
  return (
    <article className="mx-auto grid w-full max-w-2xl gap-10 px-4 py-14 sm:px-6">
      <header className="grid gap-3">
        <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
          <T k="demoPage.eyebrow" />
        </p>
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="demoPage.title" />
        </h1>
        <p className="text-lg text-ink-muted">
          <T k="demoPage.lead" />
        </p>
      </header>

      {SECTIONS.map(({ title, items }) => (
        <section key={title} className="grid gap-3">
          <h2 className="font-serif text-2xl">
            <T k={title} />
          </h2>
          <ul className="grid list-disc gap-2 pl-5 text-ink-muted marker:text-line-strong">
            {items.map((item) => (
              <li key={item}>
                <T k={item} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-sm text-ink-muted">
        <RichT
          k="demoPage.try"
          tags={{
            card: <span className="font-mono whitespace-nowrap text-ink" />,
            link: (
              <Link
                href={routes.books()}
                className="font-medium text-accent underline-offset-4 hover:underline"
              />
            ),
          }}
        />
      </p>
    </article>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { Link, T } from "@/i18n/client";
import { isLocale } from "@/i18n/config";
import type { MessageKey } from "@/i18n/messages";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

/** The moods, in order: each has a label and a one-line blurb. */
const MOODS = ["dark", "escape", "think", "past", "edge", "heart"] as const;

/** The WebSite + shop JSON-LD, in the page's language. */
async function StructuredData({ params }: { params: PageProps<"/[lang]">["params"] }) {
  const { lang } = await params;
  return <HomeJsonLd lang={isLocale(lang) ? lang : "en"} />;
}

/** Title and description come from the layout; the page adds its language versions. */
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}

/** One section's words: its small label, its heading and an optional line under it. */
function Section({
  eyebrow,
  title,
  description,
  id,
}: {
  eyebrow: MessageKey;
  title: MessageKey;
  description?: MessageKey;
  id?: string;
}) {
  return (
    <section id={id}>
      <p>
        <T k={eyebrow} />
      </p>
      <h2>
        <T k={title} />
      </h2>
      {description && (
        <p>
          <T k={description} />
        </p>
      )}
    </section>
  );
}

/**
 * The home page, text only: its words in reading order with no layout or styling, the
 * starting point for a new design. The JSON-LD stays, and the moods keep `#moods` for
 * the header's "Browse by mood" link.
 */
export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <Suspense fallback={null}>
        <StructuredData params={params} />
      </Suspense>

      <section>
        <p>
          <T k="home.hero.eyebrow" />
        </p>
        <h1>
          <T k="home.hero.title" /> <T k="home.hero.titleEmphasis" />
        </h1>
        <p>
          <T k="home.hero.lead" />
        </p>
        <Link href={routes.books()}>
          <T k="home.browseAll" />
        </Link>
      </section>

      <section id="moods">
        <p>
          <T k="home.mood.eyebrow" />
        </p>
        <h2>
          <T k="home.mood.title" />
        </h2>
        <ul>
          {MOODS.map((mood) => (
            <li key={mood}>
              <T k={`mood.${mood}.label`} /> – <T k={`mood.${mood}.blurb`} />
            </li>
          ))}
        </ul>
      </section>

      <Section
        eyebrow="home.trending.eyebrow"
        title="home.trending.title"
        description="home.trending.description"
      />
      <section>
        <p>
          <T k="home.pick.eyebrow" />
        </p>
      </section>
      <Section eyebrow="home.collections.eyebrow" title="home.collections.title" />
      <Section eyebrow="home.shelf.eyebrow" title="home.shelf.title" />
      <Section eyebrow="home.new.eyebrow" title="home.new.heading" />
    </>
  );
}

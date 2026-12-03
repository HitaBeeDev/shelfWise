import type { Metadata } from "next";
import { Suspense } from "react";

import { GoogleButton } from "@/components/auth/GoogleButton";
import { SignInBand, SignInPanel } from "@/components/auth/SignInEditorial";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";

type Props = PageProps<"/[lang]/auth/signin">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("signin.meta"), robots: { index: false, follow: true } };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * ★ Sign in as an asymmetric spread: the editorial panel (SignInEditorial) on the left,
 * the form straight on the paper on the right, no card. The two fill the space under
 * the header on a laptop and scroll naturally on a short window.
 */
async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const next = safeNext(one((await searchParams).next));
  return (
    <div className="mx-auto w-full max-w-shell px-0 pt-0 pb-10 md:px-12 md:pt-6 xl:px-16">
      <SignInBand />
      <div className="grid md:min-h-[min(44rem,calc(100dvh-9.5rem))] md:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        <SignInPanel />
        <div className="grid place-items-center px-6 py-8 md:px-8 md:py-10 lg:px-10 xl:px-14">
          <div data-si-form="" className="grid w-full max-w-[25.5rem] gap-5">
            <header>
              <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
                <T k="signin.account" />
              </p>
              <h1 className="mt-2 text-[2.25rem] leading-none font-semibold tracking-[-0.025em] text-ink">
                <T k="signin.heading" />
              </h1>
              <p className="mt-2.5 text-sm text-ink-muted">
                <T k="signin.description" />
              </p>
            </header>
            <GoogleButton square />
            <SignInForm next={next} />
            <p className="text-center text-[0.8125rem] text-ink-muted">
              <T k="signin.new" />{" "}
              <Link
                href={routes.register(next)}
                className="font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-[text-decoration-color] duration-[160ms] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <T k="signin.create" />
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<Skeleton className="mx-auto my-6 h-[36rem] w-full max-w-shell rounded-none" />}
    >
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Props = PageProps<"/[lang]/auth/reset-password">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return {
    title: t("reset.meta"),
    // The token is in the URL: never index it, never leak it in the Referer header.
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const token = one((await searchParams).token);
  if (!token || token.length < 16) {
    return (
      <AuthCard title={<T k="reset.broken" />} description={<T k="reset.brokenHint" />}>
        <Link
          href={routes.forgotPassword()}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          <T k="reset.newLink" />
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={<T k="reset.title" />}>
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
}

export default function ResetPasswordPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

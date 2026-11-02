import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The token is in the URL: never index it, never leak it in the Referer header.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Props = PageProps<"/auth/reset-password">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const token = one((await searchParams).token);
  if (!token || token.length < 16) {
    return (
      <AuthCard
        title="This link doesn't work"
        description="It's incomplete or has been used already."
      >
        <Link
          href={routes.forgotPassword()}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          Get a new link
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password">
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

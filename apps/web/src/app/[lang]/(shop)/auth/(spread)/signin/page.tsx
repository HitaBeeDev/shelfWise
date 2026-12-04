import type { Metadata } from "next";
import { Suspense } from "react";

import { authLinkClass } from "@/components/auth/auth-styles";
import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/auth/signin">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("signin.meta"), robots: { index: false, follow: true } };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Why "Continue with Google" sent the reader back here (the API's `?error=`). */
const GOOGLE_ERRORS = {
  google: "google.error.google",
  "google-off": "google.error.google-off",
  "google-link": "google.error.google-link",
  "google-unverified": "google.error.google-unverified",
} as const satisfies Record<string, MessageKey>;

/** Sign in: the midnight panel is the layout's; this is the form beside it. */
async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(one(params.next));
  const error = one(params.error);
  const googleError =
    error && error in GOOGLE_ERRORS ? GOOGLE_ERRORS[error as keyof typeof GOOGLE_ERRORS] : null;
  return (
    <AuthFormColumn
      title="signin.heading"
      description="signin.description"
      footer={
        <>
          <T k="signin.new" />{" "}
          <Link href={routes.register(next)} className={cn("font-medium text-ink", authLinkClass)}>
            <T k="signin.create" />
          </Link>
        </>
      }
    >
      {googleError && (
        <p role="alert" className="text-sm text-vermilion-deep">
          <T k={googleError} />
        </p>
      )}
      <GoogleButton square />
      <SignInForm next={next} />
    </AuthFormColumn>
  );
}

export default function SignInPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[32rem] rounded-none" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

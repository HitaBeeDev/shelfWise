"use client";

import Link from "next/link";

import { useUser } from "@/components/providers/AuthProvider";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";

import { AuthCard } from "./AuthCard";
import { ResendVerificationButton } from "./ResendVerificationButton";

/** After registering: "check your inbox", with a resend button and a way to carry on. */
export function CheckInbox({ next }: { next: string }) {
  const { user, status } = useUser();

  if (status === "loading") return <Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />;

  if (user?.emailVerified) {
    return (
      <AuthCard title="Your email is confirmed" description="Nothing more to do here.">
        <Link href={next} className={buttonClasses({ size: "lg", className: "w-full" })}>
          Continue
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Check your inbox"
      description={
        user ? (
          <>
            We sent a link to <strong className="text-ink">{user.email}</strong>. Click it to
            confirm your email. It works for 24 hours.
          </>
        ) : (
          "Click the link we emailed you to confirm your email. It works for 24 hours."
        )
      }
      footer="Can't find it? Look in your spam or promotions folder."
    >
      <p className="text-sm text-ink-muted">
        You can already shop and check out. Confirming lets us link guest orders made with this
        email to your account.
      </p>
      {user ? (
        <ResendVerificationButton />
      ) : (
        <Link href={routes.signIn(routes.verifyEmail())} className="text-sm text-accent underline">
          Sign in to get a new link
        </Link>
      )}
      <Link href={next} className={buttonClasses({ size: "lg", className: "w-full" })}>
        Continue shopping
      </Link>
    </AuthCard>
  );
}

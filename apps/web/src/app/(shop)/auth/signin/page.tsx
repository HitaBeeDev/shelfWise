import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

type Props = PageProps<"/auth/signin">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const next = safeNext(one((await searchParams).next));
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to see your orders and check out faster."
      footer={
        <>
          New here?{" "}
          <Link
            href={routes.register(next)}
            className="text-accent underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton />
      <SignInForm next={next} />
    </AuthCard>
  );
}

export default function SignInPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-96 w-full max-w-md" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

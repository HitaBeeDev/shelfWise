import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";

type Props = PageProps<"/[lang]/auth/register">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("register.meta"), robots: { index: false, follow: true } };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const next = safeNext(one((await searchParams).next));
  return (
    <AuthCard
      title={<T k="register.title" />}
      description={<T k="register.description" />}
      footer={
        <>
          <T k="register.already" />{" "}
          <Link
            href={routes.signIn(next)}
            className="text-accent underline-offset-4 hover:underline"
          >
            <T k="common.signIn" />
          </Link>
        </>
      }
    >
      <GoogleButton label={<T k="register.google" />} />
      <RegisterForm next={next} />
    </AuthCard>
  );
}

export default function RegisterPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-20 h-96 w-full max-w-md" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

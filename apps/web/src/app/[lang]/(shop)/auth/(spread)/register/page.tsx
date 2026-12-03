import type { Metadata } from "next";
import { Suspense } from "react";

import { authLinkClass } from "@/components/auth/auth-styles";
import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/auth/register">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("register.meta"), robots: { index: false, follow: true } };
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Create an account: the periwinkle panel is the layout's; this is the form beside it. */
async function Body({ searchParams }: Pick<Props, "searchParams">) {
  const next = safeNext(one((await searchParams).next));
  return (
    <AuthFormColumn
      title="register.title"
      description="register.description"
      footer={
        <>
          <T k="register.already" />{" "}
          <Link href={routes.signIn(next)} className={cn("font-medium text-ink", authLinkClass)}>
            <T k="common.signIn" />
          </Link>
        </>
      }
    >
      <GoogleButton square label={<T k="register.google" />} />
      <RegisterForm next={next} />
    </AuthFormColumn>
  );
}

export default function RegisterPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[36rem] rounded-none" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

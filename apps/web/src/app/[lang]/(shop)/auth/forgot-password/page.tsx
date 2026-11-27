import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { Link, T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Props = PageProps<"/[lang]/auth/forgot-password">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("forgot.meta"), robots: { index: false, follow: true } };
}

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title={<T k="forgot.title" />}
      description={<T k="forgot.description" />}
      footer={
        <Link href={routes.signIn()} className="text-accent underline-offset-4 hover:underline">
          <T k="forgot.back" />
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}

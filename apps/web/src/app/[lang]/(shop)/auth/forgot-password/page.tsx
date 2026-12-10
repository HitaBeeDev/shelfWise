import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { Link, T } from "@/i18n/client";
import { noIndexFollowMetadata } from "@/i18n/noIndexFollowMetadata";
import { routes } from "@/lib/routes";

export const generateMetadata = noIndexFollowMetadata("forgot.meta");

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

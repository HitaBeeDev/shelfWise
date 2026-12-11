import { resetPasswordInputSchema } from "@shelfwise/shared";

import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { T } from "@/i18n/client/T";
import { firstParam } from "@/lib/first-param";

import { BrokenResetLink } from "./BrokenResetLink";

type SearchParams = PageProps<"/[lang]/auth/reset-password">["searchParams"];

export async function ResetPasswordFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const token = resetPasswordInputSchema.shape.token.safeParse(
    firstParam((await searchParams).token),
  );
  if (!token.success) return <BrokenResetLink />;
  return (
    <AuthCard title={<T k="reset.title" />}>
      <ResetPasswordForm token={token.data} />
    </AuthCard>
  );
}

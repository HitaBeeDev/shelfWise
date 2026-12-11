"use client";

import { useUser } from "@/components/providers/auth/use-user";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { AuthCard } from "./AuthCard";
import { ResendVerificationButton } from "./ResendVerificationButton";
import { useVerifyEmail } from "./verify-email/use-verify-email";
import { VerifyingCard } from "./verify-email/VerifyingCard";

export function VerifyEmailToken({ token }: { token: string }) {
  const state = useVerifyEmail(token);
  const { user } = useUser();
  const t = useT();
  const localize = useLocalizeMessage();

  if (state.kind === "verifying") return <VerifyingCard />;

  if (state.kind === "done") {
    return (
      <AuthCard title={t("verify.done")} description={t("verify.thanks")}>
        <p role="status" className="text-sm text-ink-muted">
          {t("verify.guestOrders")}
        </p>
        <Link
          href={user ? routes.accountOrders() : routes.signIn(routes.accountOrders())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {user ? t("verify.seeOrders") : t("common.signIn")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("verify.didntWork")}
      description={state.message ? localize(state.message) : t("verify.failedGeneric")}
    >
      {user ? (
        <ResendVerificationButton />
      ) : (
        <Link
          href={routes.signIn(routes.verifyEmail())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {t("verify.signInForLink")}
        </Link>
      )}
    </AuthCard>
  );
}

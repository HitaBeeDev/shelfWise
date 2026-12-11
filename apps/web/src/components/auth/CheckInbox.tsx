"use client";

import { useUser } from "@/components/providers/auth/use-user";
import { buttonClasses } from "@/components/ui/button-classes";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { AuthCard } from "./AuthCard";
import { ResendVerificationButton } from "./ResendVerificationButton";

export function CheckInbox({ next }: { next: string }) {
  const { user, status } = useUser();
  const t = useT();
  const rich = useRich();

  if (status === "loading") return <Skeleton className="mx-auto my-20 h-72 w-full max-w-md" />;

  if (user?.emailVerified) {
    return (
      <AuthCard title={t("verify.confirmed")} description={t("verify.nothing")}>
        <Link href={next} className={buttonClasses({ size: "lg", className: "w-full" })}>
          {t("common.continue")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("verify.check")}
      description={
        user
          ? rich("verify.sentTo", { b: <strong className="text-ink" /> }, { email: user.email })
          : t("verify.click")
      }
      footer={t("verify.spam")}
    >
      <p className="text-sm text-ink-muted">{t("verify.canShop")}</p>
      {user ? (
        <ResendVerificationButton />
      ) : (
        <Link href={routes.signIn(routes.verifyEmail())} className="text-sm text-accent underline">
          {t("verify.signInForLink")}
        </Link>
      )}
      <Link href={next} className={buttonClasses({ size: "lg", className: "w-full" })}>
        {t("verify.continueShopping")}
      </Link>
    </AuthCard>
  );
}

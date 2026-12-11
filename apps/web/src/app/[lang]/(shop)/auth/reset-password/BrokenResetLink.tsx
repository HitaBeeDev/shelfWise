import { AuthCard } from "@/components/auth/AuthCard";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

export function BrokenResetLink() {
  return (
    <AuthCard title={<T k="reset.broken" />} description={<T k="reset.brokenHint" />}>
      <Link
        href={routes.forgotPassword()}
        className={buttonClasses({ size: "lg", className: "w-full" })}
      >
        <T k="reset.newLink" />
      </Link>
    </AuthCard>
  );
}

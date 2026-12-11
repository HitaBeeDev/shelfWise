import { authLinkClass } from "@/components/auth/auth-styles";
import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { firstParam } from "@/lib/first-param";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";
import { cn } from "@/lib/utils";

type SearchParams = PageProps<"/[lang]/auth/register">["searchParams"];

export async function RegisterColumnFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const next = safeNext(firstParam((await searchParams).next));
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

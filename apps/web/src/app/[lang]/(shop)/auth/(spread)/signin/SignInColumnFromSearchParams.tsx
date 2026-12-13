import { authLinkClass } from "@/components/auth/auth-styles";
import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { DemoGuest } from "@/components/auth/demo/DemoGuest";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { SignInForm } from "@/components/auth/SignInForm";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { firstParam } from "@/lib/first-param";
import { routes } from "@/lib/routes";
import { safeNext } from "@/lib/safe-next";
import { cn } from "@/lib/utils";

import { GOOGLE_SIGN_IN_ERRORS } from "./googleSignInErrors";

type SearchParams = PageProps<"/[lang]/auth/signin">["searchParams"];

export async function SignInColumnFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const next = safeNext(firstParam(params.next));
  const error = firstParam(params.error);
  const googleError = error ? GOOGLE_SIGN_IN_ERRORS.get(error) : undefined;
  return (
    <AuthFormColumn
      title="signin.heading"
      description="signin.description"
      after={<DemoGuest />}
      footer={
        <>
          <T k="signin.new" />{" "}
          <Link href={routes.register(next)} className={cn("font-medium text-ink", authLinkClass)}>
            <T k="signin.create" />
          </Link>
        </>
      }
    >
      {googleError && (
        <p role="alert" className="text-sm text-vermilion-deep">
          <T k={googleError} />
        </p>
      )}
      <GoogleButton square />
      <SignInForm next={next} />
    </AuthFormColumn>
  );
}

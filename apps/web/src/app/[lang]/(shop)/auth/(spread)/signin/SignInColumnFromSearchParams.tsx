import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { DemoGuest } from "@/components/auth/demo/DemoGuest";
import { SignInForm } from "@/components/auth/SignInForm";
import { T } from "@/i18n/client/T";
import { firstParam } from "@/lib/first-param";
import { safeNext } from "@/lib/safe-next";

type SearchParams = PageProps<"/[lang]/auth/signin">["searchParams"];

export async function SignInColumnFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const next = safeNext(firstParam((await searchParams).next));
  return (
    <AuthFormColumn
      title="signin.heading"
      description="signin.description"
      after={<DemoGuest />}
      footer={<T k="footer.noLogin" />}
    >
      <SignInForm next={next} />
    </AuthFormColumn>
  );
}

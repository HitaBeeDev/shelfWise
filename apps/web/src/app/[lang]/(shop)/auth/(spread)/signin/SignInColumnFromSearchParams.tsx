import { AuthFormColumn } from "@/components/auth/AuthFormColumn";
import { ExploreDemo } from "@/components/auth/demo/ExploreDemo";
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
    <AuthFormColumn>
      <ExploreDemo next={next} />
    </AuthFormColumn>
  );
}

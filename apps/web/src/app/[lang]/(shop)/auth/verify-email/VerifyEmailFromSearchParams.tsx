import { CheckInbox } from "@/components/auth/CheckInbox";
import { VerifyEmailToken } from "@/components/auth/VerifyEmailToken";
import { firstParam } from "@/lib/first-param";
import { safeNext } from "@/lib/safe-next";

type SearchParams = PageProps<"/[lang]/auth/verify-email">["searchParams"];

/** Without `?token=` it's the "check your inbox" page after registering. */
export async function VerifyEmailFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = firstParam(params.token);
  if (token) return <VerifyEmailToken token={token} />;
  return <CheckInbox next={safeNext(firstParam(params.next), "/")} />;
}

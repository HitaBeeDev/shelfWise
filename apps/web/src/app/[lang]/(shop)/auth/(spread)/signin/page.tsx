import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { noIndexFollowMetadata } from "@/i18n/noIndexFollowMetadata";

import { SignInColumnFromSearchParams } from "./SignInColumnFromSearchParams";

export const generateMetadata = noIndexFollowMetadata("signin.meta");

export default function SignInPage({ searchParams }: PageProps<"/[lang]/auth/signin">) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[24rem] rounded-none" />}>
      <SignInColumnFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

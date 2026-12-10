import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";

import { generateSignInMetadata } from "./generateSignInMetadata";
import { SignInColumnFromSearchParams } from "./SignInColumnFromSearchParams";

export const generateMetadata = generateSignInMetadata;

export default function SignInPage({ searchParams }: PageProps<"/[lang]/auth/signin">) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[32rem] rounded-none" />}>
      <SignInColumnFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

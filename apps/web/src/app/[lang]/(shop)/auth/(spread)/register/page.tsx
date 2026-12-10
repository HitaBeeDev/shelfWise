import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { noIndexFollowMetadata } from "@/i18n/noIndexFollowMetadata";

import { RegisterColumnFromSearchParams } from "./RegisterColumnFromSearchParams";

export const generateMetadata = noIndexFollowMetadata("register.meta");

export default function RegisterPage({ searchParams }: PageProps<"/[lang]/auth/register">) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[36rem] rounded-none" />}>
      <RegisterColumnFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

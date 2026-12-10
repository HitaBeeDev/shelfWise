import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";

import { generateRegisterMetadata } from "./generateRegisterMetadata";
import { RegisterColumnFromSearchParams } from "./RegisterColumnFromSearchParams";

export const generateMetadata = generateRegisterMetadata;

export default function RegisterPage({ searchParams }: PageProps<"/[lang]/auth/register">) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-[36rem] rounded-none" />}>
      <RegisterColumnFromSearchParams searchParams={searchParams} />
    </Suspense>
  );
}

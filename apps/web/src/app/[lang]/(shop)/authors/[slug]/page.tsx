import { Suspense } from "react";

import { AuthorSkeleton } from "@/components/shop/author/AuthorSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { AuthorFromParams } from "./AuthorFromParams";
import { generateAuthorMetadata } from "./generateAuthorMetadata";

export const generateMetadata = generateAuthorMetadata;

export default function AuthorPage({ params }: PageProps<"/[lang]/authors/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="authorPage.error" />}>
        <Suspense fallback={<AuthorSkeleton />}>
          <AuthorFromParams params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}

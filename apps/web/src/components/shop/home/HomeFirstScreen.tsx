import { type ReactNode, Suspense } from "react";

import { Arrow } from "@/components/shop/home/Arrow";
import { GalleryHeading } from "@/components/shop/home/GalleryHeading";
import { HomeContainer } from "@/components/shop/home/HomeContainer";
import { HomeGallery } from "@/components/shop/home/HomeGallery";
import { StreamedSection } from "@/components/shop/home/StreamedSection";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

/**
 * The first screen, as one composition. From 1024px wide it is exactly the viewport under
 * the demo strip (28px) and header (72px + 2px rule): 100dvh less 6.375rem, never shorter
 * than 36rem (shorter screens scroll rather than squeeze) nor taller than 48rem (past that,
 * the covers, sized by the panels' width, could only gain empty colour around them; the
 * extra height is left as room below). The statement and the gallery's heading take what
 * they need; the gallery takes the rest (flex-1, min-h-0), so its covers are whole. As the
 * window gets shorter, the whitespace gives way first (top padding, then the gaps), then
 * the headline (capped by height), and only then the covers; the open panel's words and
 * purchase controls are never what gives.
 */
export function HomeFirstScreen({ statement }: { statement: ReactNode }) {
  return (
    <HomeContainer
      className={cn(
        "flex flex-col gap-5 pt-5 pb-14 lg:h-[clamp(36rem,calc(100dvh-6.375rem),48rem)] lg:gap-6 lg:pb-4",
        "[@media(max-height:860px)]:lg:gap-4 [@media(max-height:860px)]:lg:pt-3",
        "[@media(max-height:760px)]:lg:gap-3 [@media(max-height:760px)]:lg:pt-2 [@media(max-height:760px)]:lg:pb-3",
      )}
    >
      <Suspense fallback={<div className="h-[13rem] shrink-0" />}>{statement}</Suspense>
      <section aria-labelledby="edit-title" className="flex min-h-0 flex-1 flex-col gap-3">
        <GalleryHeading />
        <div className="min-h-0 flex-1">
          <StreamedSection
            fallback={<Skeleton className="h-[25rem] w-full rounded-none lg:h-full" />}
          >
            <HomeGallery />
          </StreamedSection>
        </div>
      </section>
      <p
        aria-hidden
        className="hidden shrink-0 items-center justify-between text-xs font-semibold text-ink-muted uppercase lg:flex"
      >
        <span>
          <T k="home.cue.next" />
        </span>
        <Arrow direction="down" className="size-3.5" />
      </p>
    </HomeContainer>
  );
}

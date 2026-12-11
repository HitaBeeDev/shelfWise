import { Suspense } from "react";

import { CollectionSpreads } from "@/components/shop/home/CollectionSpreads/CollectionSpreads";
import { FeatureSpread } from "@/components/shop/home/FeatureSpread";
import { HomeContainer } from "@/components/shop/home/HomeContainer";
import { HomeFirstScreen } from "@/components/shop/home/HomeFirstScreen";
import { HomeMotion } from "@/components/shop/home/HomeMotion/HomeMotion";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { StreamedSection } from "@/components/shop/home/StreamedSection";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves/PersonalShelves";
import { Skeleton } from "@/components/ui/Skeleton";

import { BestsellersFromParams } from "./BestsellersFromParams";
import { generateHomeMetadata } from "./generateHomeMetadata";
import { HomeJsonLdFromParams } from "./HomeJsonLdFromParams";
import { HomeStatementFromParams } from "./HomeStatementFromParams";
import { MoodRoomFromParams } from "./MoodRoomFromParams";

export const generateMetadata = generateHomeMetadata;

export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <HomeMotion />
      <Suspense fallback={null}>
        <HomeJsonLdFromParams params={params} />
      </Suspense>

      <HomeFirstScreen statement={<HomeStatementFromParams params={params} />} />

      {/* N° 02 on the same paper, a page turn rather than a new block: compact padding,
          its own masthead row instead of a band of colour. */}
      <HomeContainer className="py-10 lg:py-12">
        <StreamedSection fallback={<Skeleton className="h-[36rem] w-full rounded-none" />}>
          <BestsellersFromParams params={params} />
        </StreamedSection>
      </HomeContainer>

      <StreamedSection fallback={<Skeleton className="h-[40rem] w-full rounded-none" />}>
        <FeatureSpread />
      </StreamedSection>

      <StreamedSection fallback={<Skeleton className="h-[44rem] w-full rounded-none" />}>
        <MoodRoomFromParams params={params} />
      </StreamedSection>

      <StreamedSection fallback={<Skeleton className="h-[60rem] w-full rounded-none" />}>
        <CollectionSpreads />
      </StreamedSection>

      {/* The practical end of the page: the opt-in (or the reader's own shelves) and the
          shop's facts, compact, right before the footer. */}
      <HomeContainer className="grid gap-8 pt-8 pb-10 lg:gap-10 lg:pt-10 lg:pb-12">
        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />
        <ShoppingInfo />
      </HomeContainer>
    </>
  );
}

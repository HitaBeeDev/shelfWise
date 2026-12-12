"use client";

import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

import { BadgeSamples } from "./BadgeSamples";
import { ButtonSamples } from "./ButtonSamples";
import { ColourSwatches } from "./ColourSwatches";
import { CoverSamples } from "./CoverSamples";
import { FieldSamples } from "./FieldSamples";
import { FormDemo } from "./FormDemo";
import { OverlaySamples } from "./OverlaySamples";
import { ShowcaseSection } from "./ShowcaseSection";
import { StateSamples } from "./StateSamples";
import { TypeSamples } from "./TypeSamples";

const SAMPLE_TABS = [
  { id: "about", label: "About", content: <p className="text-sm">Description…</p> },
  { id: "details", label: "Details", content: <p className="text-sm">ISBN, pages…</p> },
  { id: "reviews", label: "Reviews (12)", content: <p className="text-sm">Reviews…</p> },
];

export function Showcase() {
  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest text-ink-muted uppercase">Dev only</p>
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
            Shelfwise design system
          </h1>
        </div>
        <ThemeToggle />
      </header>
      <ShowcaseSection title="Colour">
        <ColourSwatches />
      </ShowcaseSection>
      <ShowcaseSection title="Type">
        <TypeSamples />
      </ShowcaseSection>
      <ShowcaseSection title="Buttons">
        <ButtonSamples />
      </ShowcaseSection>
      <ShowcaseSection title="Form fields">
        <FieldSamples />
      </ShowcaseSection>
      <ShowcaseSection title="Badges">
        <BadgeSamples />
      </ShowcaseSection>
      <ShowcaseSection title="Book covers + price">
        <CoverSamples />
      </ShowcaseSection>
      <ShowcaseSection title="Overlays">
        <OverlaySamples />
      </ShowcaseSection>
      <ShowcaseSection title="Tabs">
        <Tabs label="Book details" tabs={SAMPLE_TABS} />
      </ShowcaseSection>
      <ShowcaseSection title="Pagination">
        <Pagination page={5} totalPages={20} hrefForPage={(p) => `/design?page=${p}`} />
      </ShowcaseSection>
      <ShowcaseSection title="Forms">
        <FormDemo />
      </ShowcaseSection>
      <ShowcaseSection title="Loading, empty, error">
        <StateSamples />
      </ShowcaseSection>
    </main>
  );
}

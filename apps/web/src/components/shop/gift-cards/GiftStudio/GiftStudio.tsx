"use client";

import { useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";

import { BalanceDialog } from "../BalanceDialog";
import { Done } from "./Done";
import { GIFT_STUDIO_CSS } from "./gift-studio-css";
import type { Stage } from "./GiftStudio.types";
import { StageControls } from "./StageControls";
import { StageHeading } from "./StageHeading";
import { studioStageStyle } from "./studio-stage-style";
import { StudioCard } from "./StudioCard";
import { StudioStrip } from "./StudioStrip";
import { StudioTopBar } from "./StudioTopBar";
import { useAmountChoice } from "./use-amount-choice";
import { useCardFlip } from "./use-card-flip";
import { useCardWobble } from "./use-card-wobble";
import { useGiftStudio } from "./use-gift-studio";
import { useHeadingFocus } from "./use-heading-focus";

/** One form state for all three steps, and one card that moves between them. */
export function GiftStudio() {
  const uid = useId();
  const formId = `${uid}-form`;
  const [stage, setStage] = useState<Stage>(1);
  const { cardRef, rememberCardPlace } = useCardFlip(stage);
  const { headingRef, markMoved } = useHeadingFocus(stage);
  const studio = useGiftStudio(uid, { stage, setStage, rememberCardPlace, markMoved });
  const { details, bought, set } = studio;
  const amount = useAmountChoice(set);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const { wobbleRef, wobble } = useCardWobble();

  return (
    <section
      data-studio=""
      style={studioStageStyle(details.design)}
      aria-labelledby={`${uid}-title`}
      className="flex min-h-[calc(100dvh-6.25rem)] flex-col"
    >
      <style href="gift-studio" precedence="default">
        {GIFT_STUDIO_CSS}
      </style>
      <div className="mx-auto flex w-full max-w-shell flex-1 flex-col px-6 md:px-12 xl:px-16">
        <StudioTopBar
          titleId={`${uid}-title`}
          stage={bought ? null : stage}
          onCheckBalance={() => setBalanceOpen(true)}
        />
        {bought ? (
          <Done card={bought} details={details} onAnother={studio.restart} />
        ) : (
          <form
            id={formId}
            noValidate
            onSubmit={studio.submit}
            data-stage={stage}
            className="grid flex-1 content-center gap-x-10 gap-y-7 py-8 lg:gap-y-[clamp(1rem,3dvh,1.5rem)] lg:py-[clamp(1.25rem,4dvh,2.5rem)]"
          >
            <StageHeading key={`h${stage}`} stage={stage} ref={headingRef} />
            <StudioCard
              details={details}
              stage={stage}
              rollKey={amount.rollKey}
              cardRef={cardRef}
              wobbleRef={wobbleRef}
            />
            <StageControls
              key={`c${stage}`}
              uid={uid}
              studio={studio}
              amount={amount}
              onDesign={(design) => {
                set("design", design);
                wobble();
              }}
            />
          </form>
        )}
      </div>
      {!bought && (
        <StudioStrip
          stage={stage}
          formId={formId}
          paying={studio.paying}
          onStep={studio.goTo}
          onBack={() => studio.goTo((stage - 1) as Stage)}
          total={formatCents(details.amountCents)}
        />
      )}
      <BalanceDialog open={balanceOpen} onClose={() => setBalanceOpen(false)} />
    </section>
  );
}

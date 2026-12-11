import type { Ref } from "react";

import { GiftCardArt } from "../GiftCardPreview/GiftCardArt";
import type { Details, Stage } from "./GiftStudio.types";

interface StudioCardProps {
  details: Details;
  stage: Stage;
  rollKey: number;
  cardRef: Ref<HTMLDivElement>;
  wobbleRef: Ref<HTMLDivElement>;
}

/** The one card: moved, never rebuilt. */
export function StudioCard({ details, stage, rollKey, cardRef, wobbleRef }: StudioCardProps) {
  return (
    <div className="st-card w-full max-w-[34rem]" ref={cardRef}>
      <div data-st-tilt="">
        <div ref={wobbleRef}>
          <GiftCardArt
            design={details.design}
            amountCents={details.amountCents}
            recipientName={details.recipientName}
            senderName={details.senderName}
            rollKey={rollKey}
          />
        </div>
      </div>
      {/* The note that travels with the card: under it in the email, under it here. */}
      {stage === 2 && details.message.trim() && (
        <p className="mt-5 max-w-[30rem] font-editorial text-[1.125rem] leading-snug break-words italic">
          “{details.message.trim()}”
        </p>
      )}
    </div>
  );
}

"use client";

import { addDays } from "@shelfwise/shared";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

import { PaymentPanel } from "./PaymentPanel";
import { Review } from "./Review";
import type { useGiftStudio } from "./use-gift-studio";
import { WhenFieldset } from "./WhenFieldset";

export function DeliveryStep({
  uid,
  studio,
}: {
  uid: string;
  studio: ReturnType<typeof useGiftStudio>;
}) {
  const t = useT();
  const format = useFormat();
  const { details, today, paying, set } = studio;
  const deliveryLine =
    details.deliverOn === today
      ? t("giftShop.now")
      : t("giftShop.later", { date: format.date(`${details.deliverOn}T12:00:00Z`) });
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <WhenFieldset
        uid={uid}
        dateId={studio.fieldId("deliverOn")}
        today={today}
        when={studio.when}
        deliverOn={details.deliverOn}
        error={studio.errors.deliverOn}
        disabled={paying}
        deliveryLine={deliveryLine}
        onWhen={(option) => {
          studio.setWhen(option);
          if (option === "now") set("deliverOn", today);
          else if (details.deliverOn === today) set("deliverOn", addDays(today, 1));
        }}
        onDate={(date) => set("deliverOn", date)}
      />
      <div className="grid content-start gap-4">
        <Review
          details={details}
          deliveryLine={deliveryLine}
          onEdit={paying ? undefined : studio.goTo}
        />
        {paying && (
          <PaymentPanel
            id={`${uid}-pay`}
            details={details}
            onBought={studio.setBought}
            onClose={() => studio.setPaying(false)}
          />
        )}
      </div>
    </div>
  );
}

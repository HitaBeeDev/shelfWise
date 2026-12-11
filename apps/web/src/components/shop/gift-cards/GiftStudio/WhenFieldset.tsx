"use client";

import { addDays, GIFT_CARD_SCHEDULE_DAYS } from "@shelfwise/shared";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ErrorTag } from "./ErrorTag";
import { FIELD_CLASSES } from "./gift-studio.constants";
import { Legend } from "./Legend";

interface WhenFieldsetProps {
  uid: string;
  dateId: string;
  today: string;
  when: "now" | "later";
  deliverOn: string;
  error: string | undefined;
  disabled: boolean;
  deliveryLine: string;
  onWhen: (when: "now" | "later") => void;
  onDate: (date: string) => void;
}

export function WhenFieldset(props: WhenFieldsetProps) {
  const { uid, dateId, today, when, deliverOn, error, onWhen, onDate } = props;
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <fieldset disabled={props.disabled} className="grid content-start gap-3">
      <Legend>{t("giftStudio.when")}</Legend>
      {(["now", "later"] as const).map((option) => (
        <label
          key={option}
          className="group/when flex cursor-pointer items-center gap-3 border-b border-current/25 pb-3"
        >
          <input
            type="radio"
            name={`${uid}-when`}
            value={option}
            checked={when === option}
            onChange={() => onWhen(option)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="grid size-4 place-items-center border border-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current"
          >
            <span className="size-2 scale-0 bg-current transition-transform duration-150 group-has-checked/when:scale-100" />
          </span>
          <span className="text-[0.9375rem] font-medium">{t(`giftStudio.${option}`)}</span>
        </label>
      ))}
      {when === "later" && (
        <div data-st-date="" className="grid gap-1.5 pt-1">
          <label htmlFor={dateId} className="text-sm font-medium">
            {t("giftShop.sendOn")}
          </label>
          <input
            id={dateId}
            type="date"
            min={addDays(today, 1)}
            max={addDays(today, GIFT_CARD_SCHEDULE_DAYS)}
            value={deliverOn}
            aria-invalid={Boolean(error)}
            onChange={(e) => onDate(e.target.value || today)}
            className={cn(FIELD_CLASSES, "max-w-64")}
          />
          {error && <ErrorTag id={`${uid}-date-error`}>{localize(error)}</ErrorTag>}
        </div>
      )}
      <p aria-live="polite" className="text-[0.8125rem] opacity-85">
        {props.deliveryLine}
      </p>
    </fieldset>
  );
}

"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";

import { actionArrow, stepAction } from "../checkout-styles";

export function ContinueButton({ nextTitle }: { nextTitle: string }) {
  const t = useT();
  return (
    <button type="submit" className={stepAction()}>
      {t("form.continueTo", { step: nextTitle })}
      <Arrow className={actionArrow} />
    </button>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "../CatalogNavigation/use-catalog-navigation";
import { Option } from "./FilterPanel.types";
import { Group } from "./Group";

export function RadioGroup({
  legend,
  options,
  open = false,
}: {
  legend: MessageKey;
  options: Option[];
  /** Open even while nothing is chosen in it. */
  open?: boolean;
}) {
  const t = useT();
  const text = (label: Option["label"]) =>
    typeof label === "string" ? t(label) : "msg" in label ? t(label.msg, label.vars) : label;
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const name = useId();
  const selected =
    options.find((o) =>
      Object.entries(o.params).every(([k, v]) => (searchParams.get(k) ?? undefined) === v),
    ) ?? options[0];

  return (
    <Group title={t(legend)} open={open || selected !== options[0]}>
      <fieldset className="grid gap-0.5">
        <legend className="sr-only">{t(legend)}</legend>
        {options.map((option, index) => (
          <label
            key={index}
            className={cn(
              "group/opt flex min-h-8 cursor-pointer items-center gap-2.5 px-2.5 text-sm text-ink transition-colors duration-(--motion-fast) hover:bg-ink/5 pointer-coarse:min-h-11",
              "has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ink",
            )}
          >
            <input
              type="radio"
              name={name}
              checked={option === selected}
              onChange={() => setParams(option.params)}
              className="size-3.5 shrink-0 appearance-none rounded-full border-[1.5px] border-current bg-paper shadow-[inset_0_0_0_7px_var(--color-paper)] transition-[box-shadow,background-color] duration-(--motion-fast) ease-page checked:bg-ink checked:shadow-[inset_0_0_0_2.5px_var(--color-paper)] pointer-coarse:size-5"
            />
            <span className="transition-[translate] duration-(--motion-fast) ease-page group-hover/opt:translate-x-0.5">
              {text(option.label)}
            </span>
          </label>
        ))}
      </fieldset>
    </Group>
  );
}

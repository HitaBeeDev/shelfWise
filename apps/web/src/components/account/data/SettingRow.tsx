"use client";

import { type ReactNode, useId } from "react";

import { Disclosure } from "@/components/account/settings/Disclosure";
import { useT } from "@/i18n/client/use-t";

export type SettingRowIds = { titleId: string; descriptionId: string };

export function SettingRow({
  id,
  title,
  description,
  note,
  control,
  details,
  children,
}: {
  id: string;
  title: ReactNode;
  description: ReactNode;
  note?: ReactNode;
  control?: (ids: SettingRowIds) => ReactNode;
  details?: ReactNode;
  children?: ReactNode;
}) {
  const t = useT();
  const titleId = useId();
  const descriptionId = useId();
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-b border-line py-4"
    >
      <div className="grid content-start gap-1">
        <h3 id={titleId} className="font-medium">
          {title}
        </h3>
        <div id={descriptionId} className="grid gap-0.5 text-sm">
          <p className="text-ink-muted">{description}</p>
          {note}
        </div>
        {details && (
          <Disclosure label={t("data.howItWorks")} className="pt-1">
            {details}
          </Disclosure>
        )}
      </div>
      <div className="flex items-start justify-end">{control?.({ titleId, descriptionId })}</div>
      {children && <div className="col-span-2">{children}</div>}
    </section>
  );
}

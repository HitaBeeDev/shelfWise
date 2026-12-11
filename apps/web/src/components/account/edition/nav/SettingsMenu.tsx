"use client";

import { NavDisclosure } from "@/components/shop/nav/NavDisclosure/NavDisclosure";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SettingsLinks } from "./SettingsLinks";

export function SettingsMenu({
  inSettings,
  previewing,
}: {
  inSettings: boolean;
  previewing: boolean;
}) {
  const t = useT();
  return (
    <div className="relative flex shrink-0 items-center border-l border-line pl-2 sm:border-0 sm:pl-0">
      {inSettings && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute right-2 bottom-0 left-4 h-0.5 bg-vermilion sm:right-3 sm:left-3",
            "transition-opacity duration-(--motion-fast) ease-page",
            previewing ? "opacity-0" : "opacity-100",
          )}
        />
      )}
      <NavDisclosure
        align="end"
        panelClassName="w-64"
        buttonClassName={cn(
          "h-12 rounded-none px-2 text-sm font-medium hover:bg-transparent aria-expanded:bg-transparent sm:px-3 sm:text-[0.9375rem]",
          inSettings && "font-semibold",
        )}
        ariaLabel={t("edition.nav.settings")}
        label={
          <>
            <span className="sm:hidden">{t("edition.nav.settingsShort")}</span>
            <span className="hidden sm:inline">{t("edition.nav.settings")}</span>
          </>
        }
      >
        <SettingsLinks />
      </NavDisclosure>
    </div>
  );
}

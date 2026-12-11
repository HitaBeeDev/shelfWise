"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { groupLabelClass, MENU_SECTIONS, rowClass } from "./account-menu.constants";

export function AccountMenuSections({ isAdmin }: { isAdmin: boolean }) {
  const t = useT();
  return MENU_SECTIONS.map((section, i) => (
    <div key={i} className="border-t border-line py-2">
      {section.map((group, j) => (
        <div key={group.label ?? j} className={cn(j > 0 && "mt-1")}>
          {group.label && <p className={groupLabelClass}>{t(group.label)}</p>}
          <ul>
            {group.links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={rowClass}>
                  {t(label)}
                </Link>
              </li>
            ))}
            {group.label === "accountMenu.group.account" && isAdmin && (
              <li>
                <Link href={routes.admin.dashboard()} className={rowClass}>
                  {t("account.admin")}
                </Link>
              </li>
            )}
          </ul>
        </div>
      ))}
    </div>
  ));
}

import { type Locale } from "@/i18n/config/config.types";

import { JsonLd } from "../JsonLd";
import { breadcrumbList } from "./breadcrumb-list";
import { Crumb } from "./BreadcrumbJsonLd.types";

export function BreadcrumbJsonLd({ crumbs, lang }: { crumbs: Crumb[]; lang: Locale }) {
  return <JsonLd data={breadcrumbList(crumbs, lang)} />;
}

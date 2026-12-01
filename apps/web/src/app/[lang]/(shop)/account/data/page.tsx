import { DataAndPersonalization } from "@/components/account/DataAndPersonalization";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.data");

export default function DataPage() {
  return <DataAndPersonalization />;
}

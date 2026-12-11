import { LegalBody } from "@/components/legal/LegalBody";
import { ByLang } from "@/i18n/client/ByLang";

import { generateImpressumMetadata } from "./generateImpressumMetadata";

export const generateMetadata = generateImpressumMetadata;

/**
 * Impressum (§ 5 DDG, § 18 Abs. 1 MStV) and Datenschutzerklärung (Art. 13 GDPR) on one
 * page; /datenschutz redirects to #datenschutz. Operator details come from IMPRESSUM_*.
 */
export default function ImpressumPage() {
  return <ByLang en={<LegalBody lang="en" />} de={<LegalBody lang="de" />} />;
}

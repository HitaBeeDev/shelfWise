import type { Metadata } from "next";

import { getT, type MessageKey } from "./messages";
import { getLang, publicPageMetadata } from "./server";

export const staticPageMetadata =
  (path: string, titleKey: MessageKey, descriptionKey: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
    const lang = await getLang(params);
    const t = getT(lang);
    return publicPageMetadata(path, lang, { title: t(titleKey), description: t(descriptionKey) });
  };

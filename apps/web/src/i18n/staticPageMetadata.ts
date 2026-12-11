import type { Metadata } from "next";

import { getT } from "./messages/get-t";
import { type MessageKey } from "./messages/messages.types";
import { getLang } from "./server/get-lang";
import { publicPageMetadata } from "./server/public-page-metadata";

export const staticPageMetadata =
  (path: string, titleKey: MessageKey, descriptionKey: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
    const lang = await getLang(params);
    const t = getT(lang);
    return publicPageMetadata(path, lang, { title: t(titleKey), description: t(descriptionKey) });
  };

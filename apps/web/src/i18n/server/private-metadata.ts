import type { Metadata } from "next";

import { type MessageKey } from "../messages/messages.types";
import { getServerT } from "./get-server-t";

/**
 * `export const generateMetadata = privateMetadata("accountPage.orders")`: a translated
 * title for a private page that search engines must not index.
 */
export const privateMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: false },
  });

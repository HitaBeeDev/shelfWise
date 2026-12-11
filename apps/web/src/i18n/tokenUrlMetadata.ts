import type { Metadata } from "next";

import type { MessageKey } from "./messages/messages.types";
import { getServerT } from "./server/get-server-t";

// The token is in the URL: never index it, never leak it in the Referer header.
export const tokenUrlMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  });

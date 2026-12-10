import type { Metadata } from "next";

import type { MessageKey } from "./messages";
import { getServerT } from "./server";

// The token is in the URL: never index it, never leak it in the Referer header.
export const tokenUrlMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  });

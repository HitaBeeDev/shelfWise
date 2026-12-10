import type { Metadata } from "next";

import type { MessageKey } from "./messages";
import { getServerT } from "./server";

export const noIndexFollowMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: true },
  });

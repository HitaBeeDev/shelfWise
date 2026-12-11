import type { Metadata } from "next";

import type { MessageKey } from "./messages/messages.types";
import { getServerT } from "./server/get-server-t";

export const noIndexFollowMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: true },
  });

import { useState } from "react";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";

export function useAnnouncement() {
  const t = useT();
  const [announcement, setAnnouncement] = useState("");
  return { announcement, announce: (key: MessageKey) => setAnnouncement(t(key)) };
}

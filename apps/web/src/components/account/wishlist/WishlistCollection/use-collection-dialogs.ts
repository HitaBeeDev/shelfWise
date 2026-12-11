"use client";

import { useState } from "react";

/** Which dialog is open; "Manage" counts its openings so each starts from the saved settings. */
export function useCollectionDialogs() {
  const [dialog, setDialog] = useState<"new" | "manage" | null>(null);
  const [manageRound, setManageRound] = useState(0);
  return {
    dialog,
    manageRound,
    openNew: () => setDialog("new"),
    openManage: () => {
      setManageRound((n) => n + 1);
      setDialog("manage");
    },
    close: () => setDialog(null),
  };
}

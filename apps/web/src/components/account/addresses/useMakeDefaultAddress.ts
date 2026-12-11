import type { SavedAddress } from "@shelfwise/shared";
import { useState } from "react";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { SavedAddressMutations } from "./address-book.types";

export function useMakeDefaultAddress(update: SavedAddressMutations["update"], onDone: () => void) {
  const t = useT();
  const toast = useToast();
  const localize = useLocalizeMessage();
  const [settingDefault, setSettingDefault] = useState<string | null>(null);

  const makeDefault = async (address: SavedAddress) => {
    setSettingDefault(address.id);
    try {
      await update.mutateAsync({ id: address.id, body: { isDefault: true } });
      onDone();
    } catch (error) {
      toast({
        title: t("addresses.defaultFailed"),
        description: error instanceof Error ? localize(error.message) : undefined,
        variant: "error",
      });
    } finally {
      setSettingDefault(null);
    }
  };

  return { settingDefault, makeDefault };
}

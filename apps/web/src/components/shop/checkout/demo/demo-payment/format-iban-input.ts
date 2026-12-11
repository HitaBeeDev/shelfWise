import { formatIban } from "@shelfwise/shared";

export const formatIbanInput = (raw: string) => formatIban(raw).slice(0, 42);

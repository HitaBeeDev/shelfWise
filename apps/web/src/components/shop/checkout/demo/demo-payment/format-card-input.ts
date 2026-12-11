import { formatCardNumber } from "@shelfwise/shared";

export const formatCardInput = (raw: string) => formatCardNumber(raw);

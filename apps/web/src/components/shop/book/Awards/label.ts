import type { Award } from "@shelfwise/shared";

export const label = (award: Award) => (award.year ? `${award.name}, ${award.year}` : award.name);

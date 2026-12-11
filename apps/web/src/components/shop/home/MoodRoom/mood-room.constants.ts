import type { MoodKey } from "../home-data/load-moods";

/**
 * Every pair passes AA for small text: ink on lime 13.5:1, on periwinkle 7:1, on ochre
 * 9.5:1, on parchment 13:1; paper on midnight 13:1, on burgundy 9.9:1.
 */
export const ROOMS: Record<MoodKey, { bg: string; dark: boolean }> = {
  think: { bg: "#dce780", dark: false }, // acid lime
  night: { bg: "#202940", dark: true }, // midnight
  heart: { bg: "#6b2d39", dark: true }, // burgundy
  elsewhere: { bg: "#8c9ef0", dark: false }, // periwinkle
  challenge: { bg: "#e8b04b", dark: false }, // ochre
  past: { bg: "#ece2cb", dark: false }, // parchment
};

/** Shared by the italic chosen mood and the plain others. */
export const ROW = "3.5rem";

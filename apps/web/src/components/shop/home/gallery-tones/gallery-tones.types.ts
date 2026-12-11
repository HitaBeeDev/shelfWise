import { TONES } from "./gallery-tones.constants";

export type ToneName = keyof typeof TONES;

export type Tone = (typeof TONES)[ToneName];

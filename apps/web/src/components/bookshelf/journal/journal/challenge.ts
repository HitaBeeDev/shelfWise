/** One segment per book up to this goal; above it, each segment stands for several. */
export const SEGMENTS_MAX = 24;

export const SEGMENTS_LARGE = 20;

export interface Challenge {
  read: number;
  target: number;
  /** Real, and may pass 100 when the reader goes beyond their goal. */
  percent: number;
  remaining: number;
  beyond: number;
  segments: number;
  filled: number;
}

export function challenge(read: number, target: number): Challenge {
  const segments = target <= SEGMENTS_MAX ? target : SEGMENTS_LARGE;
  return {
    read,
    target,
    percent: Math.round((read / target) * 100),
    remaining: Math.max(0, target - read),
    beyond: Math.max(0, read - target),
    segments,
    filled: Math.min(segments, Math.floor((read / target) * segments)),
  };
}

import type { StatusTone } from "../data/status-tone";

export const DOT: Record<StatusTone, string> = {
  done: "bg-[#3f7a4f]",
  pending: "bg-[#c08a2a]",
  moving: "bg-ink",
  inactive: "bg-ink/35",
  failed: "bg-[#b8321f]",
};

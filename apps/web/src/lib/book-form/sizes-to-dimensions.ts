import { parseCentimetres } from "./parse-centimetres";

/** The three size fields → millimetres, or null when they're empty (checked above). */
export function sizesToDimensions(height: string, width: string, depth: string) {
  const [h, w, d] = [height, width, depth].map(parseCentimetres);
  return typeof h === "number" && typeof w === "number" && typeof d === "number"
    ? { heightMm: h, widthMm: w, depthMm: d }
    : null;
}

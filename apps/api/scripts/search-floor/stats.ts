const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

export const quantile = (xs: number[], p: number) =>
  sorted(xs)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!;

export const round = (x: number) => Math.round(x * 1000) / 1000;

const CANDIDATE_FLOORS = [0.5, 0.53, 0.54, 0.55, 0.6, 0.62, 0.64, 0.66, 0.68, 0.7, 0.72, 0.75, 0.8];

/** For each candidate floor: the relevant hits it would cut, the nonsense it would empty. */
export function floorTable(
  relevant: number[],
  bestRelevant: number[],
  nonsense: { nearest: number }[],
) {
  return CANDIDATE_FLOORS.map((floor) => ({
    maxDistance: floor,
    relevantHitsCut: relevant.filter((d) => d > floor).length,
    relevantHitsCutShare: round(relevant.filter((d) => d > floor).length / relevant.length),
    queriesLosingTheirBestHit: bestRelevant.filter((d) => d > floor).length,
    nonsenseEmptied: nonsense.filter((n) => n.nearest > floor).length,
  }));
}

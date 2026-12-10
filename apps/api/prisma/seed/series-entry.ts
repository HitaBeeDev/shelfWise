export interface SeriesSeed {
  slug: string;
  name: string;
  /**
   * A volume has a `position` (and a `reading` place when the story's order differs, on
   * every volume of that series); a box set has `covers`, the numbers it holds; a
   * companion book has neither.
   */
  works: { key: string; position?: number; reading?: number; covers?: number[] }[];
}

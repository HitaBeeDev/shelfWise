// The catalog quality rules live in @shelfwise/shared (packages/shared/src/catalog-rules.ts)
// so the API's live Open Library catalog and these scripts apply the same ones.
export {
  isBoxSet,
  notTheBookReason,
  priceFor,
  stockFor,
  toFormat,
  toLanguage,
  toPages,
  toTags,
  toYear,
} from "@shelfwise/shared";

/**
 * A cell that a spreadsheet would run as a formula (=, +, -, @) gets a leading
 * apostrophe; `fromCell` takes it off again on import, so the round trip is exact.
 */
export const FORMULA = /^[=+\-@\t\r]/;

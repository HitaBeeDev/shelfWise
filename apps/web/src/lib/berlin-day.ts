/** Days since the epoch on Berlin's calendar, so a daily rotation turns at local midnight. */
export const berlinDay = (now = new Date()) =>
  Math.floor(
    Date.parse(now.toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" })) / 86_400_000,
  );

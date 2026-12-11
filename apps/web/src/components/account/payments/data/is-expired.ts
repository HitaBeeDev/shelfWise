export function isExpired(month: number | null, year: number | null, now = new Date()) {
  if (!month || !year) return false;
  return year * 12 + month - 1 < now.getFullYear() * 12 + now.getMonth();
}

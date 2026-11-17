/**
 * A random ISBN-13 with a valid check digit, for books a test inserts directly. Admin
 * lists (inventory, books) return every book through the shared schema, which checks the
 * digit: one test book with a made-up ISBN would make those lists fail for every file
 * running at the same time.
 */
export function testIsbn(): string {
  const head = `978${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  const sum = [...head].reduce((n, digit, i) => n + Number(digit) * (i % 2 ? 3 : 1), 0);
  return `${head}${(10 - (sum % 10)) % 10}`;
}

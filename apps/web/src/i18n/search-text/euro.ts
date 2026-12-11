/** "€12.5" → "12,50 €" */
export function euro(text: string): string {
  const value = Number(text.slice(1));
  return Number.isInteger(value) ? `${value} €` : `${value.toFixed(2).replace(".", ",")} €`;
}

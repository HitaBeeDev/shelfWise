export const distance = (m: number, decimal: string) =>
  m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace(".", decimal)} km`;

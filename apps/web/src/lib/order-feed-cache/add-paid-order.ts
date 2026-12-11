import { type AdminKpis } from "@shelfwise/shared";

/** A newly paid order adds to today, 7 and 30 days, the AOV and today's chart column. */
export function addPaidOrder(kpis: AdminKpis, totalCents: number): AdminKpis {
  const add = (p: AdminKpis["orders"], n: number) => ({
    today: p.today + n,
    last7Days: p.last7Days + n,
    last30Days: p.last30Days + n,
  });
  const revenueCents = add(kpis.revenueCents, totalCents);
  const orders = add(kpis.orders, 1);
  const series = [...kpis.revenueSeries];
  const today = series.at(-1);
  if (today) {
    series[series.length - 1] = {
      ...today,
      revenueCents: today.revenueCents + totalCents,
      orders: today.orders + 1,
    };
  }
  return {
    ...kpis,
    revenueCents,
    orders,
    averageOrderValueCents: Math.round(revenueCents.last30Days / orders.last30Days),
    revenueSeries: series,
  };
}

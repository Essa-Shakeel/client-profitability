// Pure math for Client Profitability. No DOM: unit-tested in Node.
// Revenue is the monthly fee. Labour cost is hours x each person's cost per hour.

const key = (s) => String(s ?? '').trim().toLowerCase();
const num0 = (x) => Math.max(0, Number(x) || 0);

/**
 * @param team    [{name, rate}]            rate = internal cost per hour
 * @param clients [{name, fee, expenses}]   fee = monthly billing, expenses = direct costs
 * @param time    [{client, person, hours}] hours logged in the month
 * @param target  minimum acceptable margin as a fraction (0.45 = 45%)
 */
export function profitability({ team = [], clients = [], time = [], target = 0 } = {}) {
  const list = clients.filter((c) => key(c.name));
  const rates = new Map(team.map((p) => [key(p.name), num0(p.rate)]));
  const acc = new Map(list.map((c) => [key(c.name), { hours: 0, labour: 0 }]));
  let unmatched = 0;

  for (const t of time) {
    const hours = num0(t.hours);
    if (hours === 0) continue;
    const a = acc.get(key(t.client));
    if (!a || !rates.has(key(t.person))) { unmatched++; continue; }
    a.hours += hours;
    a.labour += hours * rates.get(key(t.person));
  }

  const sorted = list.map((c) => {
    const { hours, labour } = acc.get(key(c.name));
    const revenue = num0(c.fee);
    const expenses = num0(c.expenses);
    const cost = labour + expenses;
    const profit = revenue - cost;
    return {
      name: String(c.name).trim(),
      revenue, hours, labour, expenses, cost, profit,
      margin: revenue > 0 ? profit / revenue : null,
      rate: hours > 0 ? revenue / hours : null,
      below: revenue > 0 && profit / revenue < target,
    };
  }).sort((a, b) => (a.margin === null) - (b.margin === null) || b.margin - a.margin);

  const rows = sorted.map((r, i) => ({ ...r, rank: i + 1 }));
  const total = (k) => rows.reduce((s, r) => s + r[k], 0);
  const revenue = total('revenue');
  const hours = total('hours');
  return {
    rows,
    revenue,
    cost: total('cost'),
    profit: total('profit'),
    hours,
    margin: revenue > 0 ? total('profit') / revenue : null,
    rate: hours > 0 ? revenue / hours : null,
    below: rows.filter((r) => r.below).length,
    unmatched,
  };
}

// UI wiring for Client Profitability.
import { $, money, pct, num, kpis, table, rowEditor, onInput, readForm, store, ready } from './ui.js';
import { barChart } from './chart.js';
import { profitability } from './calc.js';

const saved = store('client-profitability');
const DEFAULTS = {
  team: [
    { name: 'Dana Kowalczyk', rate: 62 },
    { name: 'Marco Ferreira', rate: 44 },
    { name: 'Jess Tremblay', rate: 38 },
    { name: 'Owen Pelletier', rate: 55 },
  ],
  clients: [
    { name: 'Lakeshore Plumbing Ltd.', fee: 3200, expenses: 120 },
    { name: 'Maple & Pine Dental', fee: 2850, expenses: 65 },
    { name: 'Riverside Bakehouse', fee: 1450, expenses: 0 },
    { name: 'Windsor Auto Glass', fee: 2400, expenses: 210 },
    { name: 'Ouellette Law Group', fee: 4100, expenses: 380 },
    { name: 'Harrow Street Brewing', fee: 1900, expenses: 0 },
  ],
  time: [
    { client: 'Lakeshore Plumbing Ltd.', person: 'Dana Kowalczyk', hours: 4 },
    { client: 'Lakeshore Plumbing Ltd.', person: 'Marco Ferreira', hours: 12 },
    { client: 'Lakeshore Plumbing Ltd.', person: 'Jess Tremblay', hours: 16 },
    { client: 'Maple & Pine Dental', person: 'Dana Kowalczyk', hours: 3 },
    { client: 'Maple & Pine Dental', person: 'Jess Tremblay', hours: 22 },
    { client: 'Riverside Bakehouse', person: 'Jess Tremblay', hours: 14 },
    { client: 'Riverside Bakehouse', person: 'Marco Ferreira', hours: 4 },
    { client: 'Windsor Auto Glass', person: 'Dana Kowalczyk', hours: 2 },
    { client: 'Windsor Auto Glass', person: 'Owen Pelletier', hours: 9 },
    { client: 'Windsor Auto Glass', person: 'Marco Ferreira', hours: 6 },
    { client: 'Ouellette Law Group', person: 'Dana Kowalczyk', hours: 18 },
    { client: 'Ouellette Law Group', person: 'Owen Pelletier', hours: 24 },
    { client: 'Ouellette Law Group', person: 'Jess Tremblay', hours: 10 },
    { client: 'Harrow Street Brewing', person: 'Jess Tremblay', hours: 30 },
    { client: 'Harrow Street Brewing', person: 'Marco Ferreira', hours: 5 },
  ],
};

const data = saved.get(DEFAULTS);
const onChange = () => render();
const team = rowEditor($('#team'), {
  columns: [
    { key: 'name', label: 'Team member', type: 'text', placeholder: 'e.g. Dana Kowalczyk' },
    { key: 'rate', label: 'Cost per hour ($)', type: 'number', min: 0 },
  ],
  rows: data.team, blank: { name: '', rate: 0 }, addLabel: '+ Add person', onChange,
});
const clients = rowEditor($('#clients'), {
  columns: [
    { key: 'name', label: 'Client', type: 'text', placeholder: 'e.g. Maple & Pine Dental' },
    { key: 'fee', label: 'Monthly fee ($)', type: 'number', min: 0 },
    { key: 'expenses', label: 'Direct expenses ($)', type: 'number', min: 0 },
  ],
  rows: data.clients, blank: { name: '', fee: 0, expenses: 0 }, addLabel: '+ Add client', onChange,
});
const time = rowEditor($('#time'), {
  columns: [
    { key: 'client', label: 'Client', type: 'text' },
    { key: 'person', label: 'Team member', type: 'text' },
    { key: 'hours', label: 'Hours', type: 'number', min: 0 },
  ],
  rows: data.time, blank: { client: '', person: '', hours: 0 }, addLabel: '+ Add hours', onChange,
});

function render() {
  const target = (readForm($('#inputs')).target || 0) / 100;
  const lists = { team: team.get(), clients: clients.get(), time: time.get() };
  saved.set(lists);
  const r = profitability({ ...lists, target });

  kpis($('#kpis'), [
    { label: 'Revenue per month', value: money(r.revenue, 0), tone: 'main' },
    { label: 'Profit per month', value: money(r.profit, 0), tone: r.profit >= 0 ? 'good' : 'bad' },
    { label: 'Portfolio margin', value: pct(r.margin, 1) },
    { label: 'Revenue per hour worked', value: money(r.rate) },
  ]);

  const flagged = r.rows.filter((x) => x.below).map((x) => x.name);
  const parts = [];
  if (!r.rows.length) parts.push('Add a client to see its margin.');
  else if (flagged.length) parts.push(`${flagged.length} of ${r.rows.length} clients are under the ${num(target * 100, 0)}% target: ${flagged.join(', ')}.`);
  else parts.push(`Every client clears the ${num(target * 100, 0)}% target margin.`);
  if (r.unmatched) parts.push(`${num(r.unmatched)} time ${r.unmatched === 1 ? 'row matches' : 'rows match'} no client or team member and ${r.unmatched === 1 ? 'is' : 'are'} not billed.`);
  $('#verdict').textContent = parts.join(' ');

  table($('#table'), ['Rank', 'Client', 'Fee', 'Hours', 'Cost', 'Profit', 'Margin', 'Revenue per hour', 'Flag'],
    r.rows.map((x) => [x.rank, x.name, money(x.revenue, 0), num(x.hours, 1), money(x.cost, 0), money(x.profit, 0),
      pct(x.margin, 2), money(x.rate), x.margin === null ? 'No fee' : x.below ? 'Below target' : 'OK']),
    { num: [0, 2, 3, 4, 5, 6, 7], highlight: r.rows.flatMap((x, i) => (x.below ? [i] : [])) });

  barChart($('#chart'), {
    labels: r.rows.map((x) => x.name),
    series: [{ name: 'Profit', data: r.rows.map((x) => x.profit) }],
    y: (v) => money(v, 0),
  });
}

onInput($('#inputs'), render);
render(); ready();

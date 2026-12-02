import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profitability } from '../js/calc.js';

const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('$3,000 fee and 20 hours at $50 cost: profit 2000, margin 66.67%, $150 per hour', () => {
  const r = profitability({
    team: [{ name: 'Dana', rate: 50 }],
    clients: [{ name: 'Lakeshore', fee: 3000, expenses: 0 }],
    time: [{ client: 'Lakeshore', person: 'Dana', hours: 20 }],
  });
  const c = r.rows[0];
  near(c.cost, 1000);
  near(c.profit, 2000);
  near(c.margin, 2 / 3, 1e-9);
  near(c.rate, 150, 1e-9);
});

test('direct expenses are added to labour: 300 + 10x40 + 5x60 = 1000 cost on a 2000 fee', () => {
  const r = profitability({
    team: [{ name: 'Dana', rate: 40 }, { name: 'Jess', rate: 60 }],
    clients: [{ name: 'Maple', fee: 2000, expenses: 300 }],
    time: [{ client: 'Maple', person: 'Dana', hours: 10 }, { client: 'Maple', person: 'Jess', hours: 5 }],
    target: 0.45,
  });
  const c = r.rows[0];
  near(c.labour, 700);
  near(c.cost, 1000);
  near(c.profit, 1000);
  near(c.margin, 0.5, 1e-9);
  near(c.rate, 2000 / 15, 1e-9);
  assert.equal(c.below, false);
});

test('a client with no hours: cost is only expenses, effective rate is null', () => {
  const r = profitability({ clients: [{ name: 'Riverside', fee: 1000, expenses: 100 }] });
  const c = r.rows[0];
  near(c.cost, 100);
  near(c.profit, 900);
  near(c.margin, 0.9, 1e-9);
  assert.equal(c.rate, null);
  assert.equal(r.hours, 0);
});

test('time rows that match no client or person are counted, not billed', () => {
  const r = profitability({
    team: [{ name: 'Dana', rate: 50 }],
    clients: [{ name: 'Maple', fee: 1000, expenses: 0 }],
    time: [
      { client: 'Ghost', person: 'Dana', hours: 5 },
      { client: 'Maple', person: 'Nobody', hours: 3 },
      { client: 'Maple', person: 'Dana', hours: 0 },
    ],
  });
  assert.equal(r.unmatched, 2);
  assert.equal(r.rows[0].labour, 0);
  near(r.rows[0].profit, 1000);
});

test('clients rank by margin and only those under target are flagged', () => {
  const r = profitability({
    team: [{ name: 'Dana', rate: 50 }],
    clients: [{ name: 'A', fee: 1000 }, { name: 'B', fee: 1000 }],
    time: [{ client: 'A', person: 'Dana', hours: 10 }, { client: 'B', person: 'Dana', hours: 20 }],
    target: 0.45,
  });
  assert.deepEqual(r.rows.map((x) => x.name), ['A', 'B']);
  near(r.rows[0].margin, 0.5, 1e-9);
  near(r.rows[1].margin, 0, 1e-9);
  assert.equal(r.rows[0].below, false);
  assert.equal(r.rows[1].below, true);
  assert.equal(r.below, 1);
  near(r.revenue, 2000);
  near(r.profit, 500);
  near(r.margin, 0.25, 1e-9);
  near(r.hours, 30);
});

test('no clients gives zero totals and null ratios, never NaN', () => {
  const r = profitability({});
  assert.equal(r.rows.length, 0);
  assert.equal(r.revenue, 0);
  assert.equal(r.margin, null);
  assert.equal(r.rate, null);
});

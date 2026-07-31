const request = require('supertest');
const https = require('https');
const { app, db, clearDb, registerUser } = require('./helpers');

const MOCK_RATES = {
  result: 'success',
  base: 'CAD',
  rates: { CAD: 1, USD: 0.74, EUR: 0.68, GBP: 0.58, JPY: 108.5 },
};

const BASE = {
  amount: 100,
  currency: 'CAD',
  amount_cad: 100,
  category: 'Food & Dining',
  description: 'Groceries',
  date: '2026-07-10',
};

// Mock https.get so tests never hit the real exchange-rate API.
// jest.spyOn patches the already-loaded https module; since dashboard.js calls
// https.get() at request time (not at load time), the spy is active in time.
beforeAll(() => {
  jest.spyOn(https, 'get').mockImplementation((url, callback) => {
    const mockRes = {
      on: jest.fn().mockImplementation(function (event, cb) {
        if (event === 'data') cb(JSON.stringify(MOCK_RATES));
        if (event === 'end') cb();
        return this;
      }),
    };
    callback(mockRes);
    return { on: jest.fn() };
  });
});

afterAll(() => {
  jest.restoreAllMocks();
});

beforeEach(() => clearDb());

// ─── GET /api/dashboard/summary ───────────────────────────────────────────────

describe('GET /api/dashboard/summary', () => {
  it('returns 401 when not authenticated', async () => {
    await request(app).get('/api/dashboard/summary').expect(401);
  });

  it('returns zeros for a user with no expenses', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.get('/api/dashboard/summary').expect(200);
    expect(res.body.total).toBe(0);
    expect(res.body.count).toBe(0);
    expect(res.body.byCategory).toEqual([]);
    expect(Array.isArray(res.body.monthlyTrend)).toBe(true);
  });

  it('calculates total spent in CAD correctly', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, amount_cad: 100 });
    await agent.post('/api/expenses').send({ ...BASE, amount_cad: 50.50 });
    const res = await agent.get('/api/dashboard/summary').expect(200);
    expect(res.body.total).toBeCloseTo(150.5, 2);
  });

  it('counts total transactions', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send(BASE);
    await agent.post('/api/expenses').send(BASE);
    await agent.post('/api/expenses').send(BASE);
    const res = await agent.get('/api/dashboard/summary').expect(200);
    expect(res.body.count).toBe(3);
  });

  it('groups expenses by category with correct per-category totals', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, category: 'Food & Dining', amount_cad: 80 });
    await agent.post('/api/expenses').send({ ...BASE, category: 'Transport', amount_cad: 30 });
    await agent.post('/api/expenses').send({ ...BASE, category: 'Food & Dining', amount_cad: 20 });

    const res = await agent.get('/api/dashboard/summary').expect(200);
    const food = res.body.byCategory.find(c => c.category === 'Food & Dining');
    const transport = res.body.byCategory.find(c => c.category === 'Transport');

    expect(food.total).toBeCloseTo(100, 2);
    expect(food.count).toBe(2);
    expect(transport.total).toBeCloseTo(30, 2);
    expect(transport.count).toBe(1);
  });

  it('orders categories by total descending (highest first)', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, category: 'Transport', amount_cad: 30 });
    await agent.post('/api/expenses').send({ ...BASE, category: 'Food & Dining', amount_cad: 150 });
    await agent.post('/api/expenses').send({ ...BASE, category: 'Health', amount_cad: 75 });

    const res = await agent.get('/api/dashboard/summary').expect(200);
    const totals = res.body.byCategory.map(c => c.total);
    expect(totals[0]).toBeGreaterThanOrEqual(totals[1]);
    expect(totals[1]).toBeGreaterThanOrEqual(totals[2]);
  });

  it('filters by startDate', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-01', amount_cad: 50 });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10', amount_cad: 100 });

    const res = await agent.get('/api/dashboard/summary?startDate=2026-07-01').expect(200);
    expect(res.body.total).toBeCloseTo(100, 2);
    expect(res.body.count).toBe(1);
  });

  it('filters by endDate', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-01', amount_cad: 50 });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10', amount_cad: 100 });

    const res = await agent.get('/api/dashboard/summary?endDate=2026-06-30').expect(200);
    expect(res.body.total).toBeCloseTo(50, 2);
    expect(res.body.count).toBe(1);
  });

  it('filters by both startDate and endDate', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-05-01', amount_cad: 30 });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-15', amount_cad: 50 });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-20', amount_cad: 100 });

    const res = await agent.get('/api/dashboard/summary?startDate=2026-06-01&endDate=2026-06-30').expect(200);
    expect(res.body.count).toBe(1);
    expect(res.body.total).toBeCloseTo(50, 2);
  });

  it('returns monthlyTrend in ascending chronological order', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-05-10' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-15' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10' });

    const res = await agent.get('/api/dashboard/summary').expect(200);
    const months = res.body.monthlyTrend.map(m => m.month);
    expect(months.length).toBeGreaterThanOrEqual(3);
    expect(months).toEqual([...months].sort()); // already sorted ascending
  });

  it('does not include other users\' data', async () => {
    const { agent: alice } = await registerUser('alice', 'secret123');
    const { agent: bob } = await registerUser('bob', 'secret456');
    await alice.post('/api/expenses').send({ ...BASE, amount_cad: 999 });

    const res = await bob.get('/api/dashboard/summary').expect(200);
    expect(res.body.total).toBe(0);
    expect(res.body.count).toBe(0);
  });

  it('summary is unaffected by date filters on monthlyTrend (trend is always last 6 months)', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-01-01' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10' });

    // Filter summary to just July — but monthly trend shows all months
    const res = await agent.get('/api/dashboard/summary?startDate=2026-07-01').expect(200);
    expect(res.body.count).toBe(1); // filtered
    expect(res.body.monthlyTrend.length).toBeGreaterThanOrEqual(1); // trend always returned
  });
});

// ─── GET /api/dashboard/rates ──────────────────────────────────────────────────

describe('GET /api/dashboard/rates', () => {
  it('returns 401 when not authenticated', async () => {
    await request(app).get('/api/dashboard/rates').expect(401);
  });

  it('returns exchange rates with the expected structure', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.get('/api/dashboard/rates').expect(200);
    expect(res.body.result).toBe('success');
    expect(res.body.rates).toBeDefined();
    expect(res.body.rates.CAD).toBe(1);
  });

  it('includes common currency codes in the rates', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.get('/api/dashboard/rates').expect(200);
    expect(res.body.rates.USD).toBeDefined();
    expect(res.body.rates.EUR).toBeDefined();
    expect(res.body.rates.GBP).toBeDefined();
  });

  it('returns the same data on a second call (cache hit)', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res1 = await agent.get('/api/dashboard/rates').expect(200);
    const res2 = await agent.get('/api/dashboard/rates').expect(200);
    expect(res2.body.rates).toEqual(res1.body.rates);
  });
});

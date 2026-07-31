const request = require('supertest');
const { app, db, clearDb, registerUser } = require('./helpers');

const BASE = {
  amount: 25.50,
  currency: 'CAD',
  amount_cad: 25.50,
  category: 'Food & Dining',
  description: 'Lunch at Tim Hortons',
  date: '2026-07-10',
};

beforeEach(() => clearDb());

// ─── GET /api/expenses ────────────────────────────────────────────────────────

describe('GET /api/expenses', () => {
  it('returns 401 when not authenticated', async () => {
    await request(app).get('/api/expenses').expect(401);
  });

  it('returns an empty array for a brand-new user', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.get('/api/expenses').expect(200);
    expect(res.body).toEqual([]);
  });

  it('returns the user\'s expenses', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send(BASE);
    const res = await agent.get('/api/expenses').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].description).toBe('Lunch at Tim Hortons');
  });

  it('returns expenses sorted by date descending', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-01' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-05-15' });
    const res = await agent.get('/api/expenses').expect(200);
    const dates = res.body.map(e => e.date);
    expect(dates).toEqual(['2026-07-10', '2026-06-01', '2026-05-15']);
  });

  it('filters by startDate — excludes older entries', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-01' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10' });
    const res = await agent.get('/api/expenses?startDate=2026-07-01').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].date).toBe('2026-07-10');
  });

  it('filters by endDate — excludes newer entries', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-01' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-10' });
    const res = await agent.get('/api/expenses?endDate=2026-06-30').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].date).toBe('2026-06-01');
  });

  it('filters by category', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, category: 'Food & Dining' });
    await agent.post('/api/expenses').send({ ...BASE, category: 'Transport' });
    const res = await agent.get('/api/expenses?category=Transport').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].category).toBe('Transport');
  });

  it('filters by description search term (case-insensitive)', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, description: 'Coffee at Starbucks' });
    await agent.post('/api/expenses').send({ ...BASE, description: 'Gas at Petro-Canada' });
    const res = await agent.get('/api/expenses?search=coffee').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].description).toBe('Coffee at Starbucks');
  });

  it('does not return another user\'s expenses', async () => {
    const { agent: alice } = await registerUser('alice', 'secret123');
    const { agent: bob } = await registerUser('bob', 'secret456');
    await alice.post('/api/expenses').send(BASE);
    const res = await bob.get('/api/expenses').expect(200);
    expect(res.body).toEqual([]);
  });

  it('combines startDate and endDate filters', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-05-01' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-06-15' });
    await agent.post('/api/expenses').send({ ...BASE, date: '2026-07-20' });
    const res = await agent.get('/api/expenses?startDate=2026-06-01&endDate=2026-06-30').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].date).toBe('2026-06-15');
  });
});

// ─── POST /api/expenses ───────────────────────────────────────────────────────

describe('POST /api/expenses', () => {
  it('creates an expense and returns it with an id', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.post('/api/expenses').send(BASE).expect(201);
    expect(res.body.id).toBeDefined();
    expect(res.body).toMatchObject({
      amount: 25.50,
      currency: 'CAD',
      amount_cad: 25.50,
      category: 'Food & Dining',
      description: 'Lunch at Tim Hortons',
      date: '2026-07-10',
    });
  });

  it('returns 401 when not authenticated', async () => {
    await request(app).post('/api/expenses').send(BASE).expect(401);
  });

  it('returns 400 when amount is missing', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { amount, ...rest } = BASE;
    await agent.post('/api/expenses').send(rest).expect(400);
  });

  it('returns 400 when currency is missing', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { currency, ...rest } = BASE;
    await agent.post('/api/expenses').send(rest).expect(400);
  });

  it('returns 400 when amount_cad is missing', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { amount_cad, ...rest } = BASE;
    await agent.post('/api/expenses').send(rest).expect(400);
  });

  it('returns 400 when category is missing', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { category, ...rest } = BASE;
    await agent.post('/api/expenses').send(rest).expect(400);
  });

  it('returns 400 when date is missing', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { date, ...rest } = BASE;
    await agent.post('/api/expenses').send(rest).expect(400);
  });

  it('returns 400 for an invalid category', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send({ ...BASE, category: 'Vacation' }).expect(400);
  });

  it('defaults description to empty string when omitted', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const { description, ...rest } = BASE;
    const res = await agent.post('/api/expenses').send(rest).expect(201);
    expect(res.body.description).toBe('');
  });

  it('upcases the currency code', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.post('/api/expenses').send({ ...BASE, currency: 'usd' }).expect(201);
    expect(res.body.currency).toBe('USD');
  });

  it('persists the correct amount_cad for a foreign currency expense', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.post('/api/expenses')
      .send({ ...BASE, amount: 100, currency: 'USD', amount_cad: 135.14 })
      .expect(201);
    expect(res.body.amount_cad).toBeCloseTo(135.14, 2);
    expect(res.body.currency).toBe('USD');
  });

  it('persists the expense to the database', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/expenses').send(BASE);
    const row = db.prepare('SELECT COUNT(*) as n FROM expenses').get();
    expect(row.n).toBe(1);
  });

  it('accepts all valid categories', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const categories = [
      'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
      'Health', 'Bills & Utilities', 'Housing', 'Insurance',
      'Debt Payments', 'Other',
    ];
    for (const category of categories) {
      await agent.post('/api/expenses').send({ ...BASE, category }).expect(201);
    }
    const row = db.prepare('SELECT COUNT(*) as n FROM expenses').get();
    expect(row.n).toBe(categories.length);
  });
});

// ─── PUT /api/expenses/:id ────────────────────────────────────────────────────

describe('PUT /api/expenses/:id', () => {
  it('updates all fields of an expense', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const create = await agent.post('/api/expenses').send(BASE);
    const id = create.body.id;

    const res = await agent.put(`/api/expenses/${id}`).send({
      ...BASE,
      amount: 75,
      amount_cad: 75,
      category: 'Transport',
      description: 'Uber ride',
      date: '2026-07-11',
    }).expect(200);

    expect(res.body.amount).toBe(75);
    expect(res.body.category).toBe('Transport');
    expect(res.body.description).toBe('Uber ride');
    expect(res.body.date).toBe('2026-07-11');
  });

  it('returns 401 when not authenticated', async () => {
    await request(app).put('/api/expenses/1').send(BASE).expect(401);
  });

  it('returns 404 for a non-existent id', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.put('/api/expenses/999999').send(BASE).expect(404);
  });

  it('returns 404 when trying to edit another user\'s expense', async () => {
    const { agent: alice } = await registerUser('alice', 'secret123');
    const { agent: bob } = await registerUser('bob', 'secret456');
    const create = await alice.post('/api/expenses').send(BASE);
    await bob.put(`/api/expenses/${create.body.id}`).send(BASE).expect(404);
  });

  it('rejects an invalid category on update', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const create = await agent.post('/api/expenses').send(BASE);
    await agent.put(`/api/expenses/${create.body.id}`)
      .send({ ...BASE, category: 'Vacation' })
      .expect(400);
  });
});

// ─── DELETE /api/expenses/:id ─────────────────────────────────────────────────

describe('DELETE /api/expenses/:id', () => {
  it('deletes an expense and confirms it is gone', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const create = await agent.post('/api/expenses').send(BASE);
    const id = create.body.id;

    await agent.delete(`/api/expenses/${id}`).expect(200);

    const list = await agent.get('/api/expenses');
    expect(list.body).toHaveLength(0);
  });

  it('returns 401 when not authenticated', async () => {
    await request(app).delete('/api/expenses/1').expect(401);
  });

  it('returns 404 for a non-existent id', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.delete('/api/expenses/999999').expect(404);
  });

  it('returns 404 when trying to delete another user\'s expense', async () => {
    const { agent: alice } = await registerUser('alice', 'secret123');
    const { agent: bob } = await registerUser('bob', 'secret456');
    const create = await alice.post('/api/expenses').send(BASE);
    await bob.delete(`/api/expenses/${create.body.id}`).expect(404);
  });

  it('only deletes the targeted expense, leaving others intact', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const e1 = await agent.post('/api/expenses').send(BASE);
    const e2 = await agent.post('/api/expenses').send({ ...BASE, description: 'Keep this one' });

    await agent.delete(`/api/expenses/${e1.body.id}`).expect(200);

    const list = await agent.get('/api/expenses');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].description).toBe('Keep this one');
  });
});

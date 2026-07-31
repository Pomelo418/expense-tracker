const request = require('supertest');
const { app, db, clearDb, registerUser } = require('./helpers');

beforeEach(() => clearDb());

// ─── Registration ─────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  it('registers a new user and returns username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'secret123' })
      .expect(200);
    expect(res.body.username).toBe('alice');
  });

  it('sets a session cookie on successful registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'secret123' });
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('trims whitespace from username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: '  alice  ', password: 'secret123' })
      .expect(200);
    expect(res.body.username).toBe('alice');
  });

  it('stores user in the database', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'secret123' });
    const row = db.prepare('SELECT * FROM users WHERE username = ?').get('alice');
    expect(row).toBeDefined();
    expect(row.username).toBe('alice');
  });

  it('hashes the password — does not store plaintext', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'secret123' });
    const row = db.prepare('SELECT * FROM users WHERE username = ?').get('alice');
    expect(row.password_hash).not.toBe('secret123');
    expect(row.password_hash).toMatch(/^\$2[aby]\$/); // bcrypt prefix
  });

  it('returns 400 when username is missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ password: 'secret123' })
      .expect(400);
    expect(res.body.error).toBeDefined();
  });

  it('returns 400 when password is missing', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice' })
      .expect(400);
  });

  it('returns 400 for username shorter than 3 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'ab', password: 'secret123' })
      .expect(400);
    expect(res.body.error).toMatch(/3 characters/i);
  });

  it('returns 400 for password shorter than 6 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: '123' })
      .expect(400);
    expect(res.body.error).toMatch(/6 characters/i);
  });

  it('returns 409 for duplicate username', async () => {
    await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'different123' })
      .expect(409);
    expect(res.body.error).toMatch(/taken/i);
  });

  it('allows different usernames to register independently', async () => {
    await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' }).expect(200);
    await request(app).post('/api/auth/register').send({ username: 'bob', password: 'secret456' }).expect(200);
    const count = db.prepare('SELECT COUNT(*) as n FROM users').get().n;
    expect(count).toBe(2);
  });
});

// ─── Login ────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'alice', password: 'secret123' })
      .expect(200);
    expect(res.body.username).toBe('alice');
  });

  it('sets a session cookie on login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'alice', password: 'secret123' });
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('returns 401 for wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'alice', password: 'wrongpassword' })
      .expect(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('returns 401 for a non-existent user', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody', password: 'secret123' })
      .expect(401);
  });

  it('returns 400 when username is missing', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ password: 'secret123' })
      .expect(400);
  });

  it('returns 400 when password is missing', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ username: 'alice' })
      .expect(400);
  });

  it('does not leak which field is wrong (same error for bad user vs bad password)', async () => {
    const badUser = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'x' });
    const badPass = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'x' });
    expect(badUser.body.error).toBe(badPass.body.error);
  });
});

// ─── Logout ───────────────────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {
  it('returns 200 when logged out', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/auth/logout').expect(200);
  });

  it('clears the session so subsequent /me returns 401', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.post('/api/auth/logout');
    await agent.get('/api/auth/me').expect(401);
  });
});

// ─── Session check ────────────────────────────────────────────────────────────

describe('GET /api/auth/me', () => {
  it('returns user info when authenticated', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.username).toBe('alice');
    expect(res.body.userId).toBeDefined();
  });

  it('returns 401 when not authenticated', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('persists session across multiple requests', async () => {
    const { agent } = await registerUser('alice', 'secret123');
    await agent.get('/api/auth/me').expect(200);
    await agent.get('/api/auth/me').expect(200);
  });
});

/**
 * End-to-end API tests against a real PostgreSQL database (TEST_DATABASE_URL).
 * The test database is truncated before every test. Skipped when TEST_DATABASE_URL is not set.
 */
require('dotenv').config();

const hasTestDb = Boolean(process.env.TEST_DATABASE_URL);
const describeDb = hasTestDb ? describe : describe.skip;

describeDb('Sweety API', () => {
  const request = require('supertest');
  const { createApp } = require('../../src/app');
  const { pool } = require('../../src/db/pool');
  const { runMigrations } = require('../../src/db/migrate');
  const { todayIn, addDays } = require('../../src/utils/dates');
  const { env } = require('../../src/config/env');

  const app = createApp();
  const today = todayIn(env.appTimezone);

  const signUp = async (email = 'asha@example.com') => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email, password: 'Secret123' });
    return res.body.token;
  };
  const addReading = (token, body) =>
    request(app).post('/api/readings').set('Authorization', `Bearer ${token}`).send(body);

  beforeAll(runMigrations);
  beforeEach(() => pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE'));
  afterAll(() => pool.end());

  describe('auth', () => {
    it('registers, stores a bcrypt hash (never the password) and logs in', async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha', email: 'Asha@Example.com', password: 'Secret123' });
      expect(reg.status).toBe(201);
      expect(reg.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
      expect(reg.body.user.password_hash).toBeUndefined();

      const { rows } = await pool.query('SELECT password_hash FROM users');
      expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
      expect(rows[0].password_hash).not.toContain('Secret123');

      const login = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'Secret123' });
      expect(login.status).toBe(200);
      expect(login.body.token).toBeTruthy();
    });

    it('rejects duplicate emails and wrong passwords', async () => {
      await signUp();
      const dup = await request(app).post('/api/auth/register').send({ name: 'A', email: 'asha@example.com', password: 'Secret123' });
      expect(dup.status).toBeGreaterThanOrEqual(400);

      const bad = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong-pass1' });
      expect(bad.status).toBe(401);
      expect(bad.body.error.message).toBe('Invalid email or password.');
    });

    it('protects reading routes', async () => {
      const res = await request(app).get('/api/readings');
      expect(res.status).toBe(401);
    });
  });

  describe('readings validation', () => {
    let token;
    beforeEach(async () => { token = await signUp(); });

    it('creates a reading', async () => {
      const res = await addReading(token, { date: today, slot: 'AFTER_LUNCH', value: 142 });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({ date: today, slot: 'AFTER_LUNCH', slotLabel: 'After lunch', value: 142 });
    });

    it('requires a value and enforces 40–600', async () => {
      const missing = await addReading(token, { date: today, slot: 'AFTER_LUNCH' });
      expect(missing.status).toBe(400);
      expect(missing.body.error.fields.value).toBe('Please enter a glucose value.');

      const high = await addReading(token, { date: today, slot: 'AFTER_LUNCH', value: 601 });
      expect(high.body.error.fields.value).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('rejects a future date', async () => {
      const res = await addReading(token, { date: addDays(today, 1), slot: 'AFTER_LUNCH', value: 120 });
      expect(res.status).toBe(400);
      expect(res.body.error.fields.date).toBe('Date cannot be in the future.');
    });

    it('allows only one reading per slot per day', async () => {
      await addReading(token, { date: today, slot: 'AFTER_LUNCH', value: 120 });
      const res = await addReading(token, { date: today, slot: 'AFTER_LUNCH', value: 130 });
      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('You already have an After lunch reading for this date.');
    });

    it('allows at most 4 readings per day', async () => {
      for (const slot of ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
        expect((await addReading(token, { date: today, slot, value: 110 })).status).toBe(201);
      }
      const res = await addReading(token, { date: today, slot: 'AFTER_DINNER', value: 110 });
      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('You can add only 4 readings per day.');
    });

    it('lets an edit keep its own slot but not take another existing one', async () => {
      const a = (await addReading(token, { date: today, slot: 'AFTER_LUNCH', value: 120 })).body.data;
      await addReading(token, { date: today, slot: 'AFTER_DINNER', value: 150 });
      const auth = { Authorization: `Bearer ${token}` };

      const ok = await request(app).put(`/api/readings/${a.id}`).set(auth).send({ date: today, slot: 'AFTER_LUNCH', value: 125 });
      expect(ok.status).toBe(200);
      expect(ok.body.data.value).toBe(125);

      const clash = await request(app).put(`/api/readings/${a.id}`).set(auth).send({ date: today, slot: 'AFTER_DINNER', value: 125 });
      expect(clash.status).toBe(409);
    });
  });

  describe('data isolation, pagination and reports', () => {
    it('users never see or change each other\'s readings', async () => {
      const asha = await signUp('asha@example.com');
      const ravi = await signUp('ravi@example.com');
      const mine = (await addReading(asha, { date: today, slot: 'AFTER_LUNCH', value: 120 })).body.data;

      const list = await request(app).get('/api/readings').set('Authorization', `Bearer ${ravi}`);
      expect(list.body.data).toHaveLength(0);

      const del = await request(app).delete(`/api/readings/${mine.id}`).set('Authorization', `Bearer ${ravi}`);
      expect(del.status).toBe(404);
    });

    it('paginates GET /readings', async () => {
      const token = await signUp();
      for (let i = 0; i < 5; i += 1) {
        await addReading(token, { date: addDays(today, -i), slot: 'MORNING_FASTING', value: 100 + i });
      }
      const res = await request(app).get('/api/readings?page=2&limit=2').set('Authorization', `Bearer ${token}`);
      expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
      expect(res.body.data.map((r) => r.date)).toEqual([addDays(today, -2), addDays(today, -3)]);
    });

    it('computes highest, lowest, average (1 decimal) and count; month ranges match the brief', async () => {
      const token = await signUp();
      const auth = { Authorization: `Bearer ${token}` };
      // Fixed past dates around the brief's example (selected date 15 Oct 2025)
      await addReading(token, { date: '2025-10-15', slot: 'MORNING_FASTING', value: 100 });
      await addReading(token, { date: '2025-10-15', slot: 'AFTER_LUNCH', value: 151 });
      await addReading(token, { date: '2025-10-01', slot: 'AFTER_DINNER', value: 120 });
      await addReading(token, { date: '2025-09-30', slot: 'AFTER_DINNER', value: 90 });
      await addReading(token, { date: '2025-08-31', slot: 'AFTER_DINNER', value: 300 }); // outside every range

      const daily = (await request(app).get('/api/reports/daily?date=2025-10-15').set(auth)).body.data;
      expect(daily.summary).toEqual({ count: 2, highest: 151, lowest: 100, average: 125.5 });
      expect(daily.readings.map((r) => r.slotLabel)).toEqual(['Morning (fasting)', 'After lunch']);

      const mtd = (await request(app).get('/api/reports/month-to-date?date=2025-10-15').set(auth)).body.data;
      expect(mtd.range).toEqual({ from: '2025-10-01', to: '2025-10-15' });
      expect(mtd.summary).toEqual({ count: 3, highest: 151, lowest: 100, average: 123.7 });

      const monthly = (await request(app).get('/api/reports/monthly?date=2025-10-15').set(auth)).body.data;
      expect(monthly.range).toEqual({ from: '2025-09-01', to: '2025-09-30' });
      expect(monthly.summary).toEqual({ count: 1, highest: 90, lowest: 90, average: 90 });
    });

    it('returns an empty summary when there are no readings', async () => {
      const token = await signUp();
      const res = await request(app).get('/api/reports/daily?date=2025-10-15').set('Authorization', `Bearer ${token}`);
      expect(res.body.data.summary).toEqual({ count: 0, highest: null, lowest: null, average: null });
    });
  });
});

const request = require('supertest');
const app = require('../src/app');
const { pool, initDb } = require('../src/db');

// Every email used in tests ends with this domain so cleanup is safe
const TEST_DOMAIN = '@integration-test.example.com';

describe('POST /users (integration, real PostgreSQL, no mocks)', () => {
  beforeAll(async () => {
    await initDb();
  });

  // Clean up test data after every test
  afterEach(async () => {
    await pool.query('DELETE FROM users WHERE email LIKE $1', [
      `%${TEST_DOMAIN}`,
    ]);
  });

  afterAll(async () => {
    await pool.end();
  });

  test('creates a user and stores it in the database', async () => {
    const payload = {
      name: 'Test User',
      email: `sami${TEST_DOMAIN}`,
      password: 'secret123',
    };

    const res = await request(app).post('/users').send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: payload.name, email: payload.email });
    expect(res.body.id).toBeDefined();
    expect(res.body.password).toBeUndefined();
    expect(res.body.password_hash).toBeUndefined();

    // Verify directly in the database
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [
      payload.email,
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(res.body.id);
    expect(rows[0].name).toBe(payload.name);
    // Password must be stored hashed, never as plain text
    expect(rows[0].password_hash).not.toBe(payload.password);
    expect(rows[0].password_hash.length).toBeGreaterThan(20);
  });

  test('rejects a duplicate email with 409', async () => {
    const payload = {
      name: 'Dup User',
      email: `dup${TEST_DOMAIN}`,
      password: 'secret123',
    };

    await request(app).post('/users').send(payload).expect(201);
    const res = await request(app).post('/users').send(payload);

    expect(res.status).toBe(409);
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [
      payload.email,
    ]);
    expect(rows).toHaveLength(1);
  });

  test('rejects missing fields with 400 and stores nothing', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'No Email', password: 'secret123' });

    expect(res.status).toBe(400);
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE name = $1',
      ['No Email']
    );
    expect(rows).toHaveLength(0);
  });
});

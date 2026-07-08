const request = require('supertest');
const app = require('../src/server');

describe('Auth API', () => {
  test('GET /auth/status returns authentication status', async () => {
    const res = await request(app).get('/auth/status');
    expect(res.statusCode).toBe(200);
    expect(typeof res.body.authenticated).toBe('boolean');
  });

  test('GET /auth/calcom redirects to Cal.com booking page', async () => {
    const res = await request(app).get('/auth/calcom');
    expect(res.statusCode).toBe(302);
  });
});

import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../server/routes';
import { storage } from '../server/storage';
import { describe, it, beforeAll, expect } from 'vitest';

// We spin up an express app similar to production for testing bidding rules.

describe('Bidding logic', () => {
  const app = express();
  app.use(express.json());
  const httpServer = registerRoutes(app as any); // returns http server
  let agent: any;

  beforeAll(async () => {
    // Wait for async seed to complete (storage seeds users asynchronously)
    let attempts = 0;
    while (attempts < 20) {
      const seeded = await storage.getUserByUsername('buyer1');
      if (seeded) break;
      await new Promise(res => setTimeout(res, 100));
      attempts++;
    }
  agent = request.agent(httpServer) as any;
    const loginRes = await agent
      .post('/api/login')
      .send({ username: 'buyer1', password: 'password123' });
    if (loginRes.status !== 200) {
      console.error('Login failed status/body:', loginRes.status, loginRes.body);
    }
    expect(loginRes.status).toBe(200);
    // fetch CSRF token
    const csrfRes = await agent.get('/api/csrf-token').expect(200);
    (global as any).csrfToken = csrfRes.body.csrfToken;
  });

  it('rejects bid lower than increment', async () => {
    // existing highest for lot4-id is 540.00 (seed data). Need >= 550.
    const res = await agent
      .post('/api/lots/lot4-id/bids')
      .set('x-csrf-token', (global as any).csrfToken)
      .send({ amount: 545 })
      .expect(400);
    expect(res.body.message).toMatch(/must be at least/);
  });

  it('accepts valid increment bid', async () => {
    const res = await agent
      .post('/api/lots/lot4-id/bids')
      .set('x-csrf-token', (global as any).csrfToken)
      .send({ amount: 550 })
      .expect(201);
    expect(res.body.amount).toBe('550');
  });
});

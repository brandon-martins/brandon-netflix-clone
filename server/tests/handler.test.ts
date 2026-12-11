import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createLazyHandler } from '../src/handler.js';
import { makeApp } from './helpers.js';

const quietLog = () => {};

describe('createLazyHandler (serverless entry point)', () => {
  it('builds the app once, even for simultaneous first requests', async () => {
    const factory = vi.fn(async () => makeApp() as never);
    const handler = createLazyHandler(factory, quietLog);
    const responses = await Promise.all([
      request(handler).get('/api/health'),
      request(handler).get('/api/health'),
      request(handler).get('/api/titles/rows/trending'),
    ]);
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(factory).toHaveBeenCalledTimes(1);
    await request(handler).get('/api/health');
    expect(factory).toHaveBeenCalledTimes(1); // still reused when warm
  });

  it('answers 503 without leaking details, then recovers on the next request', async () => {
    const log = vi.fn();
    const factory = vi
      .fn()
      .mockRejectedValueOnce(new Error('connect ECONNREFUSED db.internal, password=hunter2'))
      .mockResolvedValue(makeApp());
    const handler = createLazyHandler(factory, log);

    const failed = await request(handler).get('/api/health');
    expect(failed.status).toBe(503);
    expect(failed.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(failed.headers['retry-after']).toBe('5');
    expect(JSON.stringify(failed.body)).not.toMatch(/hunter2|password|db\.internal|ECONNREFUSED/);
    expect(log).toHaveBeenCalledTimes(1);

    const recovered = await request(handler).get('/api/health');
    expect(recovered.status).toBe(200);
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it('keeps cookies and routing intact through the handler', async () => {
    const handler = createLazyHandler(async () => makeApp() as never, quietLog);
    const agent = request.agent(handler);
    expect((await agent.post('/api/auth/guest')).status).toBe(201);
    expect((await agent.get('/api/auth/me')).body.user.isGuest).toBe(true);
  });
});

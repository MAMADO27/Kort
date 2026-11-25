const mockStore = new Map();
jest.mock('../../cache/idempotency_cache', () => ({
  startReq: jest.fn(async (scope, key, fingerprint) => {
    const id = `${scope}|${key}`;
    if (mockStore.has(id)) return false; // check and set in one step, like SET NX
    mockStore.set(id, { state: 'processing', fingerprint });
    return true;
  }),
  getRecord: jest.fn(async (scope, key) => mockStore.get(`${scope}|${key}`) ?? null),
  saveResponse: jest.fn(async (scope, key, fingerprint, status, body) => {
    mockStore.set(`${scope}|${key}`, { state: 'done', fingerprint, status, body });
  }),
  deleteRecord: jest.fn(async (scope, key) => {
    mockStore.delete(`${scope}|${key}`);
  }),
}));

const express = require('express');
const request = require('supertest');
const { startReq } = require('../../cache/idempotency_cache');
const { idempotencyMiddleware } = require('../../middleware/idempotency');
const { errorHandler } = require('../../errors/error_handler');

const KEY = 'key-aaaa-1111';
let created;
let failNext;
let delayMs;

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  // x-test-user plays the role of the auth middleware
  if (req.get('x-test-user')) req.user = { id: req.get('x-test-user') };
  next();
});
app.post('/shorten', idempotencyMiddleware, async (req, res) => {
  if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
  if (failNext) {
    failNext = false;
    return res.status(500).json({ error: 'boom' });
  }
  created += 1;
  res.status(201).json({ code: `code${created}` });
});
app.use(errorHandler);

const post = (...args) => {
  const body = args[0] ?? { url: 'https://example.com/a' };
  const key = args.length > 1 ? args[1] : KEY;
  const user = args[2];
  const req = request(app).post('/shorten').send(body);
  if (key !== undefined) req.set('Idempotency-Key', key);
  if (user) req.set('x-test-user', user);
  return req;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockStore.clear();
  created = 0;
  failNext = false;
  delayMs = 0;
});

describe('idempotency middleware', () => {
  it('runs the handler every time when there is no key', async () => {
    await post(undefined, undefined);
    await post(undefined, undefined);

    expect(created).toBe(2);
    expect(startReq).not.toHaveBeenCalled();
  });

  it('replays the stored response for the same key without running the handler again', async () => {
    const first = await post();
    const second = await post();

    expect(first.status).toBe(201);
    expect(first.headers['idempotent-replayed']).toBeUndefined();
    expect(second.status).toBe(201);
    expect(second.body).toEqual(first.body);
    expect(second.headers['idempotent-replayed']).toBe('true');
    expect(created).toBe(1);
  });

  it('treats different keys as independent requests', async () => {
    const a = await post(undefined, 'key-aaaa-1111');
    const b = await post(undefined, 'key-bbbb-2222');

    expect(created).toBe(2);
    expect(a.body.code).not.toBe(b.body.code);
  });

  it('rejects the same key with a different body and does not run the handler', async () => {
    await post({ url: 'https://example.com/a' });
    const res = await post({ url: 'https://example.com/other' });

    expect(res.status).toBe(422);
    expect(created).toBe(1);
  });

  it('keeps the same key separate for different users', async () => {
    const alice = await post(undefined, KEY, 'alice');
    const bob = await post(undefined, KEY, 'bob');
    const aliceAgain = await post(undefined, KEY, 'alice');

    expect(created).toBe(2);
    expect(alice.body.code).not.toBe(bob.body.code);
    expect(aliceAgain.body).toEqual(alice.body);
  });

  it('answers 409 to a second request while the first is still running', async () => {
    delayMs = 50;

    const [a, b] = await Promise.all([post(), post()]);

    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect([a, b].find((r) => r.status === 409).headers['retry-after']).toBe('1');
    expect(created).toBe(1);

    const later = await post();
    expect(later.status).toBe(201);
    expect(later.headers['idempotent-replayed']).toBe('true');
    expect(created).toBe(1);
  });

  it('releases the key after a failed response, so a retry runs again', async () => {
    failNext = true;

    const failed = await post();
    const retry = await post();
    const replay = await post();

    expect(failed.status).toBe(500);
    expect(retry.status).toBe(201);
    expect(replay.body).toEqual(retry.body);
    expect(created).toBe(1);
  });

  it.each([['short'], ['has space!'], ['x'.repeat(129)]])(
    'rejects the malformed key %p without running the handler',
    async (key) => {
      const res = await post(undefined, key);

      expect(res.status).toBe(400);
      expect(created).toBe(0);
    }
  );

  it('carries on without idempotency when Redis fails', async () => {
    startReq.mockResolvedValueOnce(null);

    const res = await post();

    expect(res.status).toBe(201);
    expect(created).toBe(1);
  });
});
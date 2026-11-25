jest.mock('../../cache/redis_helper', () => ({
  getCache: jest.fn(),
  setCache: jest.fn(),
  deleteCache: jest.fn(),
  setIfAbsent: jest.fn(),
}));
const crypto = require('crypto');
const { getCache, setCache, deleteCache, setIfAbsent } = require('../../cache/redis_helper');
const {startReq,getRecord,saveResponse,deleteRecord} = require('../../cache/idempotency_cache');

const cacheKey = (scope, key) => {
  const scopeHash = crypto.createHash('sha256').update(scope).digest('hex');
  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  return `idempotency:${scopeHash}:${keyHash}`;
};

describe('idempotency cache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.IDEMPOTENCY_TTL_SECONDS;
    delete process.env.IDEMPOTENCY_LOCK_SECONDS;
  });

  it('starts a request with a short lock under a scoped key', async () => {
    setIfAbsent.mockResolvedValue(true);

    expect(await startReq('user:u1', 'key-1', 'fp')).toBe(true);
    expect(setIfAbsent).toHaveBeenCalledWith(
      cacheKey('user:u1', 'key-1'),
      { state: 'processing', fingerprint: 'fp', requestId: undefined },
      30
    );
  });

  it.each([[false], [null]])('passes the answer %p through', async (answer) => {
    setIfAbsent.mockResolvedValue(answer);

    expect(await startReq('user:u1', 'key-1', 'fp')).toBe(answer);
  });

  it('reads the record from the same key', async () => {
    getCache.mockResolvedValue({ state: 'done' });

    expect(await getRecord('user:u1', 'key-1')).toEqual({ state: 'done' });
    expect(getCache).toHaveBeenCalledWith(cacheKey('user:u1', 'key-1'));
  });

  it('saves the finished response for two hours', async () => {
    await saveResponse('user:u1', 'key-1', 'fp', 201, { code: 'abc' });

    expect(setCache).toHaveBeenCalledWith(
      cacheKey('user:u1', 'key-1'),
      { state: 'done', fingerprint: 'fp', status: 201, body: { code: 'abc' } },
      7200
    );
  });

  it('takes both lifetimes from the environment', async () => {
    process.env.IDEMPOTENCY_TTL_SECONDS = '60';
    process.env.IDEMPOTENCY_LOCK_SECONDS = '5';
    setIfAbsent.mockResolvedValue(true);

    await startReq('ip:1.2.3.4', 'key-1', 'fp');
    await saveResponse('ip:1.2.3.4', 'key-1', 'fp', 201, {});

    expect(setIfAbsent.mock.calls[0][2]).toBe(5);
    expect(setCache.mock.calls[0][2]).toBe(60);
  });

  it('releases the key', async () => {
    await deleteRecord('user:u1', 'key-1');

    expect(deleteCache).toHaveBeenCalledWith(cacheKey('user:u1', 'key-1'));
  });
});
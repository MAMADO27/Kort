jest.mock('../../cache/redis_helper', () => ({ getCache: jest.fn(), setCache: jest.fn() }));
const { getCache, setCache } = require('../../cache/redis_helper');
const {
  revokeToken,
  isTokenRevoked,
  setTokenCutoff,
  getTokenCutoff,
} = require('../../cache/token_cache');

const NOW_MS = Date.UTC(2026, 0, 1);
const NOW_S = NOW_MS / 1000;

describe('token cache', () => {
  let nowSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
  });

  afterEach(() => nowSpy.mockRestore());

  it('keeps a revoked jti until the token would have expired', async () => {
    await revokeToken('j1', NOW_S + 600);

    expect(setCache).toHaveBeenCalledWith('denylist:jti:j1', 1, 600);
  });

  it('does not store a token that already expired', async () => {
    await revokeToken('j1', NOW_S - 1);
    await revokeToken('j2', NOW_S);

    expect(setCache).not.toHaveBeenCalled();
  });

  it('isTokenRevoked is true only when the key exists', async () => {
    getCache.mockResolvedValueOnce(1);
    expect(await isTokenRevoked('j1')).toBe(true);

    getCache.mockResolvedValueOnce(null);
    expect(await isTokenRevoked('j2')).toBe(false);
  });

  it('stores the cutoff in seconds, the same unit as iat', async () => {
    await setTokenCutoff('u1', 900);

    expect(setCache).toHaveBeenCalledWith('denylist:user:u1', NOW_S, 900);
  });

  it('reads the cutoff from the same key', async () => {
    getCache.mockResolvedValue(12345);

    expect(await getTokenCutoff('u1')).toBe(12345);
    expect(getCache).toHaveBeenCalledWith('denylist:user:u1');
  });
});
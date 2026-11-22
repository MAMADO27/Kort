jest.mock('../../cache/redis_helper', () => ({
  getCache: jest.fn(),
  setCache: jest.fn(),
  deleteCache: jest.fn(),
}));
const { getCache, setCache, deleteCache } = require('../../cache/redis_helper');
const { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl } = require('../../cache/url_cache');

describe('url cache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCachedUrl', () => {
    it('returns null when nothing is cached', async () => {
      getCache.mockResolvedValue(null);
      expect(await getCachedUrl('abc1234')).toBeNull();
      expect(getCache).toHaveBeenCalledWith('url:abc1234');
    });

    it('returns the url when it is cached', async () => {
      getCache.mockResolvedValue({ longUrl: 'https://a.com' });
      expect(await getCachedUrl('abc1234')).toEqual({ url: { longUrl: 'https://a.com' } });
    });

    it('returns { missing: true } for the not-found marker', async () => {
      getCache.mockResolvedValue('__NOT_FOUND__');
      expect(await getCachedUrl('abc1234')).toEqual({ missing: true });
    });
  });

  describe('cacheUrl', () => {
    it('caches under a prefixed key', async () => {
      await cacheUrl('abc1234', { expiresAt: null });
      expect(setCache).toHaveBeenCalledWith('url:abc1234', { expiresAt: null }, expect.any(Number));
    });

    it('never keeps a link in the cache past its expiry', async () => {
      await cacheUrl('abc1234', { expiresAt: new Date(Date.now() + 30000) });
      expect(setCache.mock.calls[0][2]).toBeLessThanOrEqual(30);
    });
  });

  it('cacheMissing uses a short TTL', async () => {
    await cacheMissing('nope');
    expect(setCache).toHaveBeenCalledWith('url:nope', '__NOT_FOUND__', 30);
  });

  describe('clearCachedUrl', () => {
    it('clears both the code and the alias', async () => {
      await clearCachedUrl({ shortCode: 'abc1234', customAlias: 'promo' });
      expect(deleteCache).toHaveBeenCalledWith('url:abc1234');
      expect(deleteCache).toHaveBeenCalledWith('url:promo');
    });

    it('skips the alias when there is none', async () => {
      await clearCachedUrl({ shortCode: 'abc1234', customAlias: null });
      expect(deleteCache).toHaveBeenCalledTimes(1);
    });
  });
});
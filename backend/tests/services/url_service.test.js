jest.mock('../../modules/urls_model', () => ({
  createUrl: jest.fn(),
  findByShortCode: jest.fn(),
  updateUrl: jest.fn(),
  deleteUrl: jest.fn(),
  findByUserId: jest.fn(),
}));
jest.mock('../../cache/url_cache', () => ({
  getCachedUrl: jest.fn(),
  cacheUrl: jest.fn(),
  cacheMissing: jest.fn(),
  clearCachedUrl: jest.fn(),
}));
jest.mock('../../services/code_service', () => ({ createUniqueCode: jest.fn() }));
const { createUrl, findByShortCode, updateUrl, deleteUrl,findByUserId} = require('../../modules/urls_model');
const { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl } = require('../../cache/url_cache');
const { createUniqueCode } = require('../../services/code_service');
const{ encodeCursor, decodeCursor } = require('../../utils/cursor');
const {
  shortenUrl,
  getOriginalUrl,
  updateShortUrl,
  deleteShortUrl,getUserUrls
} = require('../../services/url_service');

beforeEach(() => {
  jest.clearAllMocks();
  getCachedUrl.mockResolvedValue(null);
});

const OWNER = 'u1';
const link = (extra = {}) => ({ id: 1, shortCode: 'abc1234', customAlias: null, userId: OWNER, ...extra });
const dbError = (code) => Object.assign(new Error('db'), { code });

describe('shortenUrl', () => {
  it('creates a url with a generated code', async () => {
    findByShortCode.mockResolvedValue(null);
    createUniqueCode.mockResolvedValue('abc1234');
    createUrl.mockResolvedValue({ shortCode: 'abc1234' });

    const result = await shortenUrl('https://example.com');
    expect(createUrl).toHaveBeenCalledWith({
      longUrl: 'https://example.com',shortCode: 'abc1234',customAlias: undefined,userId: undefined,});
    expect(result.shortCode).toBe('abc1234');
  });

  it('throws 409 when the custom alias is already taken', async () => {
    findByShortCode.mockResolvedValue({ customAlias: 'mine' });

    await expect(shortenUrl('https://example.com', 'mine')).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(createUrl).not.toHaveBeenCalled();
  });

  it('clears the cache after creating a url', async () => {
    const created = { shortCode: 'abc1234', customAlias: 'promo' };
    findByShortCode.mockResolvedValue(null);
    createUniqueCode.mockResolvedValue('abc1234');
    createUrl.mockResolvedValue(created);

    await shortenUrl('https://example.com', 'promo');

    expect(clearCachedUrl).toHaveBeenCalledWith(created);
  });
  it('stores the owner when a user id is given', async () => {
    findByShortCode.mockResolvedValue(null);
    createUniqueCode.mockResolvedValue('abc1234');
    createUrl.mockResolvedValue({ shortCode: 'abc1234' });
    await shortenUrl('https://example.com', undefined, 'u1');
    expect(createUrl).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1' }));
});
});

describe('getOriginalUrl', () => {
  const entry = { longUrl: 'https://example.com', isActive: true, expiresAt: null };

  it('returns the cached url without querying the database', async () => {
    getCachedUrl.mockResolvedValue({ url: { longUrl: 'https://cached.com' } });

    const result = await getOriginalUrl('abc1234');

    expect(result.longUrl).toBe('https://cached.com');
    expect(findByShortCode).not.toHaveBeenCalled();
  });

  it('throws 404 without querying the database when the code is cached as missing', async () => {
    getCachedUrl.mockResolvedValue({ missing: true });

    await expect(getOriginalUrl('abc1234')).rejects.toMatchObject({ statusCode: 404 });
    expect(findByShortCode).not.toHaveBeenCalled();
  });

  it('returns an active url and caches it', async () => {
    findByShortCode.mockResolvedValue(entry);

    const result = await getOriginalUrl('abc1234');

    expect(result).toBe(entry);
    expect(cacheUrl).toHaveBeenCalledWith('abc1234', entry);
  });

  it('throws 404 and remembers the missing code', async () => {
    findByShortCode.mockResolvedValue(null);

    await expect(getOriginalUrl('missing')).rejects.toMatchObject({ statusCode: 404 });
    expect(cacheMissing).toHaveBeenCalledWith('missing');
  });

  it('throws 410 for a disabled link and does not cache it', async () => {
    findByShortCode.mockResolvedValue({ isActive: false, expiresAt: null });

    await expect(getOriginalUrl('abc1234')).rejects.toMatchObject({ statusCode: 410 });
    expect(cacheUrl).not.toHaveBeenCalled();
  });

  it('throws 410 for an expired link and does not cache it', async () => {
    findByShortCode.mockResolvedValue({
      isActive: true,
      expiresAt: new Date(Date.now() - 60000),
    });

    await expect(getOriginalUrl('abc1234')).rejects.toMatchObject({ statusCode: 410 });
    expect(cacheUrl).not.toHaveBeenCalled();
  });
});

describe('updateShortUrl', () => {
  it('throws 404 when the code does not exist', async () => {
    findByShortCode.mockResolvedValue(null);
    await expect(updateShortUrl(OWNER, 'nope', { isActive: false })).rejects.toMatchObject({ statusCode: 404 });
  });
  it.each([['someone else', 'other'], ['nobody (guest link)', null]])(
    'throws 403 when the link belongs to %s',
    async (_label, userId) => {
      findByShortCode.mockResolvedValue(link({ userId }));
      await expect(updateShortUrl(OWNER, 'abc1234', { isActive: false })).rejects.toMatchObject({ statusCode: 403 });
      expect(updateUrl).not.toHaveBeenCalled();
    }
  );

  it('updates only the given fields by the real code and clears the cache for the old and new state', async () => {
    const before = link({ customAlias: 'old-alias' });
    const after = link({ customAlias: 'new-alias', isActive: false });
    findByShortCode.mockResolvedValueOnce(before).mockResolvedValueOnce(null);
    updateUrl.mockResolvedValue(after);
    const result = await updateShortUrl(OWNER, 'old-alias', { customAlias: 'new-alias', isActive: false });
    expect(updateUrl).toHaveBeenCalledWith('abc1234', { customAlias: 'new-alias', isActive: false });
    expect(clearCachedUrl).toHaveBeenCalledWith(before);
    expect(clearCachedUrl).toHaveBeenCalledWith(after);
    expect(result).toBe(after);
  });

  it('rejects an alias used by another link with 409', async () => {
    findByShortCode.mockResolvedValueOnce(link()).mockResolvedValueOnce(link({ id: 2, shortCode: 'zzz9999' }));
    await expect(updateShortUrl(OWNER, 'abc1234', { customAlias: 'taken' })).rejects.toMatchObject({ statusCode: 409 });
    expect(updateUrl).not.toHaveBeenCalled();
  });

  it('does not look the alias up again when it did not change', async () => {
    findByShortCode.mockResolvedValue(link({ customAlias: 'same' }));
    updateUrl.mockResolvedValue(link({ customAlias: 'same' }));
    await updateShortUrl(OWNER, 'abc1234', { customAlias: 'same' });
    expect(findByShortCode).toHaveBeenCalledTimes(1);
  });

  it('removes the alias when null is sent', async () => {
    findByShortCode.mockResolvedValue(link({ customAlias: 'old' }));
    updateUrl.mockResolvedValue(link());
    await updateShortUrl(OWNER, 'abc1234', { customAlias: null });
    expect(findByShortCode).toHaveBeenCalledTimes(1);
    expect(updateUrl).toHaveBeenCalledWith('abc1234', { customAlias: null });
  });

  it.each([['P2002', 409], ['P2025', 404]])('turns the database error %s into %i', async (code, status) => {
    findByShortCode.mockResolvedValue(link());
    updateUrl.mockRejectedValue(dbError(code));
    await expect(updateShortUrl(OWNER, 'abc1234', { isActive: false })).rejects.toMatchObject({ statusCode: status });
  });

  it('rethrows an unknown database error', async () => {
    findByShortCode.mockResolvedValue(link());
    updateUrl.mockRejectedValue(new Error('db down'));
    await expect(updateShortUrl(OWNER, 'abc1234', { isActive: false })).rejects.toThrow('db down');
  });
});

describe('deleteShortUrl', () => {
  it('throws 404 when the code does not exist', async () => {
    findByShortCode.mockResolvedValue(null);
    await expect(deleteShortUrl(OWNER, 'nope')).rejects.toMatchObject({ statusCode: 404 });
    expect(deleteUrl).not.toHaveBeenCalled();
  });

  it('throws 403 for a link of someone else', async () => {
    findByShortCode.mockResolvedValue(link({ userId: 'other' }));
    await expect(deleteShortUrl(OWNER, 'abc1234')).rejects.toMatchObject({ statusCode: 403 });
    expect(deleteUrl).not.toHaveBeenCalled();
  });

  it('deletes by the real code and clears the cache', async () => {
    const entry = link({ customAlias: 'promo' });
    findByShortCode.mockResolvedValue(entry);
    deleteUrl.mockResolvedValue({});
    await deleteShortUrl(OWNER, 'promo');
    expect(deleteUrl).toHaveBeenCalledWith('abc1234');
    expect(clearCachedUrl).toHaveBeenCalledWith(entry);
  });

  it('turns a deleted-meanwhile error into 404', async () => {
    findByShortCode.mockResolvedValue(link());
    deleteUrl.mockRejectedValue(dbError('P2025'));
    await expect(deleteShortUrl(OWNER, 'abc1234')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('getUserUrls', () => {
  const row = (id) => ({ id, shortCode: `code${id}` });

  it('asks only for the given user and returns a next cursor when there are more rows', async () => {
    findByUserId.mockResolvedValue([row(9), row(8), row(7)]); // limit 2 plus one extra

    const result = await getUserUrls('u1', { limit: 2 });

    expect(findByUserId).toHaveBeenCalledWith('u1', { limit: 2, cursorId: undefined });
    expect(result.items.map((r) => r.id)).toEqual([9, 8]);
    expect(result.nextCursor).toBe(encodeCursor(8));
  });

  it('has no next cursor on the last page', async () => {
    findByUserId.mockResolvedValue([row(2), row(1)]);

    const result = await getUserUrls('u1', { limit: 2 });

    expect(result.items).toHaveLength(2);
    expect(result.nextCursor).toBeNull();
  });

  it('decodes the cursor before querying', async () => {
    findByUserId.mockResolvedValue([]);

    await getUserUrls('u1', { limit: 10, cursor: encodeCursor(8) });

    expect(findByUserId).toHaveBeenCalledWith('u1', { limit: 10, cursorId: 8 });
  });

  it.each(['LTE', 'OTk5OTk5OTk5OTk5', '!!!'])('rejects the invalid cursor %p without querying',
    async (cursor) => {
      await expect(getUserUrls('u1', { limit: 10, cursor })).rejects.toMatchObject({ statusCode: 400 });
      expect(findByUserId).not.toHaveBeenCalled();
    }
  );
});
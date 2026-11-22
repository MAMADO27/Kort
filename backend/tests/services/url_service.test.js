jest.mock('../../modules/urls_model', () => ({
  createUrl: jest.fn(),
  findByShortCode: jest.fn(),
  updateUrl: jest.fn(),
  deleteUrl: jest.fn(),
}));
jest.mock('../../cache/url_cache', () => ({
  getCachedUrl: jest.fn(),
  cacheUrl: jest.fn(),
  cacheMissing: jest.fn(),
  clearCachedUrl: jest.fn(),
}));
jest.mock('../../services/code_service', () => ({ createUniqueCode: jest.fn() }));
const { createUrl, findByShortCode, updateUrl, deleteUrl } = require('../../modules/urls_model');
const { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl } = require('../../cache/url_cache');
const { createUniqueCode } = require('../../services/code_service');
const {
  shortenUrl,
  getOriginalUrl,
  updateShortUrl,
  deleteShortUrl,
} = require('../../services/url_service');

beforeEach(() => {
  jest.clearAllMocks();
  getCachedUrl.mockResolvedValue(null);
});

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

    await expect(updateShortUrl('missing')).rejects.toMatchObject({ statusCode: 404 });
    expect(updateUrl).not.toHaveBeenCalled();
  });

  it('disables by the real code and clears the cache', async () => {
    const entry = { shortCode: 'abc1234', customAlias: 'promo', isActive: true };
    findByShortCode.mockResolvedValue(entry);
    updateUrl.mockResolvedValue({ ...entry, isActive: false });

    const result = await updateShortUrl('promo');

    expect(updateUrl).toHaveBeenCalledWith('abc1234');
    expect(clearCachedUrl).toHaveBeenCalledWith(entry);
    expect(result.isActive).toBe(false);
  });
});

describe('deleteShortUrl', () => {
  it('throws 404 when the code does not exist', async () => {
    findByShortCode.mockResolvedValue(null);

    await expect(deleteShortUrl('missing')).rejects.toMatchObject({ statusCode: 404 });
    expect(deleteUrl).not.toHaveBeenCalled();
  });

  it('deletes by the real code and clears the cache', async () => {
    const entry = { shortCode: 'abc1234', customAlias: 'promo' };
    findByShortCode.mockResolvedValue(entry);
    deleteUrl.mockResolvedValue({});

    await deleteShortUrl('promo');

    expect(deleteUrl).toHaveBeenCalledWith('abc1234');
    expect(clearCachedUrl).toHaveBeenCalledWith(entry);
  });
});
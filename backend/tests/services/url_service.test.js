jest.mock('../../modules/urls_model', () => ({
  createUrl: jest.fn(),findByShortCode: jest.fn(),
}));
jest.mock('../../utils/redis_helper', () => ({
  getCache: jest.fn(),
  setCache: jest.fn(),
}));
const { getCache, setCache } = require('../../utils/redis_helper');
const { createUrl, findByShortCode } = require('../../modules/urls_model');
const { shortenUrl,getOriginalUrl } = require('../../services/url_service');

describe('shortenUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a url when no custom alias is given', async () => {
    findByShortCode.mockResolvedValue(null);
    createUrl.mockResolvedValue({ shortCode: 'abc1234' });

    const result = await shortenUrl('https://example.com');

    expect(createUrl).toHaveBeenCalledWith('https://example.com', expect.any(String), undefined);
    expect(result.shortCode).toBe('abc1234');
  });

  it('throws 409 when custom alias is already taken', async () => {
    findByShortCode.mockResolvedValue({ customAlias: 'mine' });

    await expect(shortenUrl('https://example.com', 'mine')).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(createUrl).not.toHaveBeenCalled();
  });

  it('retries the code generator when a collision happens', async () => {
    findByShortCode
      .mockResolvedValueOnce({ shortCode: 'dup1234' })
      .mockResolvedValueOnce(null);
    createUrl.mockResolvedValue({ shortCode: 'unique1' });

    await shortenUrl('https://example.com');

    expect(findByShortCode).toHaveBeenCalledTimes(2);
  });
});

describe('getOriginalUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the url when active and not expired', async () => {
    findByShortCode.mockResolvedValue({
      longUrl: 'https://example.com',
      isActive: true,
      expiresAt: null,
    });

    const result = await getOriginalUrl('abc1234');
    expect(result.longUrl).toBe('https://example.com');
  });

  it('throws 404 when the code does not exist', async () => {
    findByShortCode.mockResolvedValue(null);
    await expect(getOriginalUrl('missing')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('throws 410 when the link is disabled', async () => {
    findByShortCode.mockResolvedValue({ isActive: false, expiresAt: null });
    await expect(getOriginalUrl('abc1234')).rejects.toMatchObject({ statusCode: 410 });
  });

  it('throws 410 when the link has expired', async () => {
    findByShortCode.mockResolvedValue({
      isActive: true,
      expiresAt: new Date(Date.now() - 60000),
    });
    await expect(getOriginalUrl('abc1234')).rejects.toMatchObject({ statusCode: 410 });
  });
  it('returns the cached value without querying the database', async () => {
  getCache.mockResolvedValue({ longUrl: 'https://cached.com', isActive: true });

  const result = await getOriginalUrl('abc1234');

  expect(result.longUrl).toBe('https://cached.com');
  expect(findByShortCode).not.toHaveBeenCalled(); // ده اللي بيثبت إن الكاش فعلاً وفّر رحلة الداتابيز
});
});
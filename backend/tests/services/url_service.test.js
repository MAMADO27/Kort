jest.mock('../../modules/urls_model', () => ({
  createUrl: jest.fn(),findByShortCode: jest.fn(),
}));
const { createUrl, findByShortCode } = require('../../modules/urls_model');
const { shortenUrl } = require('../../services/url_service');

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
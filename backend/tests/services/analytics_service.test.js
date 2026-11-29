jest.mock('../../modules/analytics_model', () => ({
  getAnalyticsByUrlId: jest.fn(),
}));
jest.mock('../../modules/urls_model', () => ({
  findByShortCode: jest.fn(),
}));
const { getAnalyticsByUrlId } = require('../../modules/analytics_model');
const { findByShortCode } = require('../../modules/urls_model');
const { getAnalytics } = require('../../services/analytics_service');

describe('analytics ownership', () => {
  const link = (userId) => ({ id: 1, shortCode: 'abc1234', userId });

  beforeEach(() => {
    getAnalyticsByUrlId.mockResolvedValue({ clicks: 0 });
  });

  it('lets anyone read the analytics of a guest link', async () => {
    findByShortCode.mockResolvedValue(link(null));

    await expect(getAnalytics('abc1234', undefined)).resolves.toBeDefined();
  });

  it('lets the owner read the analytics of their link', async () => {
    findByShortCode.mockResolvedValue(link('u1'));

    await expect(getAnalytics('abc1234', 'u1')).resolves.toBeDefined();
  });

  it('hides an owned link from another user with 404', async () => {
    findByShortCode.mockResolvedValue(link('u1'));

    await expect(getAnalytics('abc1234', 'u2')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('hides an owned link from an anonymous visitor with 404', async () => {
    findByShortCode.mockResolvedValue(link('u1'));

    await expect(getAnalytics('abc1234', undefined)).rejects.toMatchObject({ statusCode: 404 });
  });
});
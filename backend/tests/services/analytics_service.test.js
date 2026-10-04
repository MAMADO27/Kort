jest.mock('../../modules/analytics_model', () => ({
  getAnalyticsByUrlId: jest.fn(),
}));
jest.mock('../../modules/urls_model', () => ({
  findByShortCode: jest.fn(),
}));
const { getAnalyticsByUrlId } = require('../../modules/analytics_model');
const { findByShortCode } = require('../../modules/urls_model');
const { getAnalytics } = require('../../services/analytics_service');

describe('getAnalytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws 404 when the code does not exist', async () => {
    findByShortCode.mockResolvedValue(null);

    await expect(getAnalytics('missing')).rejects.toMatchObject({ statusCode: 404 });
    expect(getAnalyticsByUrlId).not.toHaveBeenCalled();
  });

  it('returns analytics for the matching url', async () => {
    findByShortCode.mockResolvedValue({ id: 1, shortCode: 'abc1234' });
    getAnalyticsByUrlId.mockResolvedValue({
      totalClicks: 10,
      clicksByDay: [],
      countries: [],
      devices: [],
      browsers: [],
    });

    const result = await getAnalytics('abc1234');

    expect(getAnalyticsByUrlId).toHaveBeenCalledWith(1);
    expect(result.totalClicks).toBe(10);
  });
});
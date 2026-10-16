jest.mock('../../utils/sliding_window_rate_limiter', () => ({
  slidingWindowLogAllow: jest.fn(),
}));
const { slidingWindowLogAllow } = require('../../utils/sliding_window_rate_limiter');
const { rateLimiter } = require('../../middleware/rate_limiter');

describe('rateLimiter', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { ip: '1.2.3.4' };
    res = { set: jest.fn() };
    next = jest.fn();
  });

  it('allows the request when under the limit', async () => {
    slidingWindowLogAllow.mockResolvedValue({ allowed: true, retryAfterMs: 0 });

    await rateLimiter(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('rejects with 429 and sets Retry-After when over the limit', async () => {
    slidingWindowLogAllow.mockResolvedValue({ allowed: false, retryAfterMs: 4500 });

    await rateLimiter(req, res, next);

    expect(res.set).toHaveBeenCalledWith('Retry-After', 5);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 429 }));
  });
  it('lets the request through when Redis fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    slidingWindowLogAllow.mockRejectedValue(new Error('Redis down'));
    await rateLimiter(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });
});
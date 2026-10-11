jest.mock('../../config/redis_client', () => ({ redisClient: {} }));
jest.mock('../../utils/sliding_window_rate_limiter', () => ({
  slidingWindowLogAllow: jest.fn(),
}));
const { slidingWindowLogAllow } = require('../../utils/sliding_window_rate_limiter');
const { createApiKeyRateLimiter } = require('../../middleware/api_key_rate_limiter');
beforeAll(() => {
  process.env.API_KEY_PEPPER = 'test-pepper';
});

describe('createApiKeyRateLimiter', () => {
  const limiter = createApiKeyRateLimiter({ limit: 10, windowSeconds: 60 });
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { apiKey: { id: 7 } };
    res = { set: jest.fn() };
    next = jest.fn();
  });

  it('limits per key id, not per IP', async () => {
    slidingWindowLogAllow.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
    await limiter(req, res, next);
    expect(slidingWindowLogAllow).toHaveBeenCalledWith(
      expect.anything(), 'rate_limit:apikey:7', 10, 60
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects with 429 and Retry-After when over the limit', async () => {
    slidingWindowLogAllow.mockResolvedValue({ allowed: false, retryAfterMs: 2500 });
    await limiter(req, res, next);
    expect(res.set).toHaveBeenCalledWith('Retry-After', 3);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 429 }));
  });

  it('fails open when Redis fails', async () => {
    slidingWindowLogAllow.mockRejectedValue(new Error('Redis down'));
    await limiter(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });
});
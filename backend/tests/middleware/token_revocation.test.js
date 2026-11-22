const mockStore = new Map();
jest.mock('../../cache/redis_helper', () => ({
  getCache: jest.fn(async (key) => (mockStore.has(key) ? mockStore.get(key) : null)),
  setCache: jest.fn(async (key, value) => {
    mockStore.set(key, value);
  }),
}));
jest.mock('../../utils/jwt', () => ({ verifyToken: jest.fn() }));
const { verifyToken } = require('../../utils/jwt');
const { revokeToken, setTokenCutoff } = require('../../cache/token_cache');
const { requireAuth } = require('../../middleware/require_auth');

const NOW_MS = Date.UTC(2026, 0, 1);
const NOW_S = NOW_MS / 1000;

const issuedAt = (iat, jti = 'j1') => ({ sub: 'u1', jti, iat, exp: iat + 900 });

const isRejected = async (payload) => {
  verifyToken.mockReturnValue(payload);
  const next = jest.fn();
  await requireAuth({ headers: { authorization: 'Bearer t' } }, {}, next);
  return next.mock.calls[0][0]?.statusCode === 401;
};

describe('token revocation, cache and middleware together', () => {
  let nowSpy;

  beforeEach(() => {
    mockStore.clear();
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
  });

  afterEach(() => nowSpy.mockRestore());

  it('accepts everything when nothing was revoked', async () => {
    expect(await isRejected(issuedAt(NOW_S - 60))).toBe(false);
  });

  it('after logout-all, rejects older tokens and accepts tokens issued afterwards', async () => {
    await setTokenCutoff('u1', 900);

    expect(await isRejected(issuedAt(NOW_S - 60))).toBe(true);
    expect(await isRejected(issuedAt(NOW_S))).toBe(true);
    expect(await isRejected(issuedAt(NOW_S + 1))).toBe(false);
  });

  it('rejects a revoked token but not other tokens of the same user', async () => {
    await revokeToken('j1', NOW_S + 600);

    expect(await isRejected(issuedAt(NOW_S - 10, 'j1'))).toBe(true);
    expect(await isRejected(issuedAt(NOW_S - 10, 'j2'))).toBe(false);
  });
});
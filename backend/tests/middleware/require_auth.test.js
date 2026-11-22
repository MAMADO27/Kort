jest.mock('../../utils/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('../../cache/token_cache', () => ({
  isTokenRevoked: jest.fn(),
  getTokenCutoff: jest.fn(),
}));
const { verifyToken } = require('../../utils/jwt');
const { isTokenRevoked, getTokenCutoff } = require('../../cache/token_cache');
const { requireAuth, optionalAuth,authIfExists } = require('../../middleware/require_auth');

const payload = { sub: 'u1', jti: 'j1', iat: 1000, exp: 2000 };

const run = async (middleware, authorization) => {
  const req = { headers: authorization === undefined ? {} : { authorization } };
  const next = jest.fn();
  await middleware(req, {}, next);
  return { req, next };
};
const expect401 = (next) =>
  expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
const jwtError = (name) => Object.assign(new Error('jwt problem'), { name });

beforeEach(() => {
  jest.clearAllMocks();
  verifyToken.mockReturnValue(payload);
  isTokenRevoked.mockResolvedValue(false);
  getTokenCutoff.mockResolvedValue(null);
});

describe('requireAuth', () => {
  it('sets req.user from a valid token', async () => {
    const { req, next } = await run(requireAuth, 'Bearer good-token');

    expect(verifyToken).toHaveBeenCalledWith('good-token');
    expect(req.user).toEqual({ id: 'u1', jti: 'j1', exp: 2000 });
    expect(next).toHaveBeenCalledWith();
  });

  it.each([[undefined], [''], ['Basic abc'], ['Bearer'], ['Bearer a b'], [`Bearer ${'x'.repeat(2049)}`]])(
    'rejects the header %p without verifying anything',
    async (header) => {
      const { next } = await run(requireAuth, header);

      expect401(next);
      expect(verifyToken).not.toHaveBeenCalled();
    }
  );

  it.each([['JsonWebTokenError'], ['TokenExpiredError'], ['NotBeforeError']])(
    'rejects a token failing with %s',
    async (name) => {
      verifyToken.mockImplementation(() => {
        throw jwtError(name);
      });

      expect401((await run(requireAuth, 'Bearer t')).next);
    }
  );

  it('never asks Redis about a token with a bad signature', async () => {
    verifyToken.mockImplementation(() => {
      throw jwtError('JsonWebTokenError');
    });

    await run(requireAuth, 'Bearer garbage');

    expect(isTokenRevoked).not.toHaveBeenCalled();
    expect(getTokenCutoff).not.toHaveBeenCalled();
  });

  it('does not turn a configuration error into a 401', async () => {
    const broken = new Error('JWT_SECRET must be set and at least 32 characters');
    verifyToken.mockImplementation(() => {
      throw broken;
    });

    const { next } = await run(requireAuth, 'Bearer t');

    expect(next).toHaveBeenCalledWith(broken);
  });

  it.each([
    [{ jti: 'j1', iat: 1000, exp: 2000 }],
    [{ sub: 'u1', iat: 1000, exp: 2000 }],
    [{ sub: 'u1', jti: 'j1', exp: 2000 }],
    [{ sub: 'u1', jti: 'j1', iat: 1000 }],
    [{ sub: 'u1', jti: 'j1', iat: '1000', exp: 2000 }],
    [null],
  ])('rejects a payload with missing or wrong fields %p', async (badPayload) => {
    verifyToken.mockReturnValue(badPayload);

    const { next } = await run(requireAuth, 'Bearer t');

    expect401(next);
    expect(isTokenRevoked).not.toHaveBeenCalled();
  });

  it('rejects a token whose jti is on the denylist', async () => {
    isTokenRevoked.mockResolvedValue(true);

    expect401((await run(requireAuth, 'Bearer t')).next);
    expect(isTokenRevoked).toHaveBeenCalledWith('j1');
  });

  it.each([
    [2000, 1000, true], // cutoff after the token was issued
    [1000, 1000, true], // same second: rejected on purpose
    [1000, 1001, false], // token issued after the cutoff
  ])('with cutoff %p and iat %p the token is rejected: %p', async (cutoff, iat, rejected) => {
    getTokenCutoff.mockResolvedValue(cutoff);
    verifyToken.mockReturnValue({ ...payload, iat, exp: iat + 900 });

    const { next } = await run(requireAuth, 'Bearer t');

    if (rejected) expect401(next);
    else expect(next).toHaveBeenCalledWith();
    expect(getTokenCutoff).toHaveBeenCalledWith('u1');
  });
});

describe('optionalAuth', () => {
  it('sets req.user for a valid token', async () => {
    const { req, next } = await run(optionalAuth, 'Bearer good');

    expect(req.user).toEqual({ id: 'u1', jti: 'j1', exp: 2000 });
    expect(next).toHaveBeenCalledWith();
  });

  it('continues without a user when the token is missing or expired', async () => {
    const missing = await run(optionalAuth, undefined);
    expect(missing.req.user).toBeUndefined();
    expect(missing.next).toHaveBeenCalledWith();

    verifyToken.mockImplementation(() => {
      throw jwtError('TokenExpiredError');
    });
    const expired = await run(optionalAuth, 'Bearer old');
    expect(expired.req.user).toBeUndefined();
    expect(expired.next).toHaveBeenCalledWith();
  });

  it('still passes a real server error on', async () => {
    const broken = new Error('boom');
    verifyToken.mockImplementation(() => {
      throw broken;
    });

    const { next } = await run(optionalAuth, 'Bearer t');

    expect(next).toHaveBeenCalledWith(broken);
  });
});

describe('authIfExists', () => {
  it('continues as a guest without verifying anything when there is no header', async () => {
    const { req, next } = await run(authIfExists, undefined);

    expect(req.user).toBeUndefined();
    expect(verifyToken).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith();
  });

  it('sets the user for a valid token', async () => {
    const { req, next } = await run(authIfExists, 'Bearer good');

    expect(req.user).toEqual({ id: 'u1', jti: 'j1', exp: 2000 });
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a present but invalid token instead of treating it as a guest', async () => {
    verifyToken.mockImplementation(() => {
      throw jwtError('TokenExpiredError');
    });

    const { next } = await run(authIfExists, 'Bearer old');
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });
});
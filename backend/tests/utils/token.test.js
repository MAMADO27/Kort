const { signToken, verifyToken,getAccessTTL } = require('../../utils/jwt');

const SECRET = 'x'.repeat(32);

describe('token utils', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
  });

  afterEach(() => jest.useRealTimers());

  it('signs a token whose subject is the user id', () => {
    const payload = verifyToken(signToken('user-1'));

    expect(payload.sub).toBe('user-1');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('rejects a tampered payload', () => {
    const [header, , signature] = signToken('user-1').split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'admin' })).toString('base64url');

    expect(() => verifyToken(`${header}.${forged}.${signature}`)).toThrow();
  });

  it('rejects a token signed with another secret', () => {
    const token = signToken('user-1');
    process.env.JWT_SECRET = 'y'.repeat(32);

    expect(() => verifyToken(token)).toThrow();
  });

  it('rejects an unsigned (alg none) token', () => {
    const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const token = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: 'user-1' })}.`;

    expect(() => verifyToken(token)).toThrow();
  });

  it('rejects an expired token', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const token = signToken('user-1');
    jest.setSystemTime(new Date('2026-01-01T02:00:00Z'));

    expect(() => verifyToken(token)).toThrow();
  });

  it('refuses to work without a strong secret', () => {
    process.env.JWT_SECRET = 'short';

    expect(() => signToken('user-1')).toThrow();
  });
  it('gives every token a unique jti', () => {
    const a = verifyToken(signToken('user-1'));
    const b = verifyToken(signToken('user-1'));
    expect(a.jti).toBeDefined();
    expect(a.jti).not.toBe(b.jti);
});

it('reads the access token lifetime from the env, 900 seconds by default', () => {
  delete process.env.ACCESS_TOKEN_SECONDS;
  expect(getAccessTTL()).toBe(900);
  process.env.ACCESS_TOKEN_SECONDS = '60';
  expect(getAccessTTL()).toBe(60);
});
});
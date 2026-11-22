jest.mock('../../modules/user_model', () => ({ createUser: jest.fn(), findByEmail: jest.fn() }));
jest.mock('../../utils/password_hash', () => ({
  hashPassword: jest.fn(),
  verifyPassword: jest.fn(),
}));
jest.mock('../../modules/refresh_token_model', () => ({
  createRefreshToken: jest.fn(),
  findRefreshToken: jest.fn(),
  rotateRefreshToken: jest.fn(),
  revokeRefreshToken: jest.fn(),
  revokeFamily: jest.fn(),
  revokeAllForUser: jest.fn(),
}));
jest.mock('../../utils/jwt', () => ({
  signToken: jest.fn(() => 'jwt-token'),
  getAccessTTL: jest.fn(() => 900),
}));
jest.mock('../../cache/token_cache', () => ({
  revokeToken: jest.fn(),
  setTokenCutoff: jest.fn(),
}));

const { revokeToken, setTokenCutoff } = require('../../cache/token_cache');
const { createUser, findByEmail } = require('../../modules/user_model');
const { hashPassword, verifyPassword } = require('../../utils/password_hash');
const { signToken } = require('../../utils/jwt');
const { register, login ,logout,logoutAll} = require('../../services/auth_services');
const { revokeRefreshToken, revokeAllForUser } =require('../../modules/refresh_token_model');
const { hashRefreshToken } = require('../../utils/refresh_token');

beforeEach(() => {
  jest.clearAllMocks();
  hashPassword.mockResolvedValue('hashed');
  signToken.mockReturnValue('jwt-token');
});

describe('register', () => {
  const input = { name: 'Test', email: 'test@example.com', password: 'secret-password' };

  it('hashes the password and returns the user without the hash, plus a token', async () => {
    createUser.mockResolvedValue({ id: 'u1', name: 'Test', email: 'test@example.com', createdAt: new Date() });

    const result = await register(input);

    expect(hashPassword).toHaveBeenCalledWith('secret-password');
    expect(createUser).toHaveBeenCalledWith({
      name: 'Test',
      email: 'test@example.com',
      passwordHash: 'hashed',
    });
    expect(signToken).toHaveBeenCalledWith('u1');
    expect(result.accessToken).toBe('jwt-token');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('turns a unique violation into 409', async () => {
    createUser.mockRejectedValue(Object.assign(new Error('unique'), { code: 'P2002' }));

    await expect(register(input)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rethrows other errors', async () => {
    createUser.mockRejectedValue(new Error('db down'));

    await expect(register(input)).rejects.toThrow('db down');
  });
});

describe('login', () => {
  const input = { email: 'test@example.com', password: 'secret-password' };
  const user = {
    id: 'u1',
    name: 'Test',
    email: 'test@example.com',
    passwordHash: 'stored-hash',
    createdAt: new Date(),
  };

  it('logs in with the right password and never returns the hash', async () => {
    findByEmail.mockResolvedValue(user);
    verifyPassword.mockResolvedValue(true);

    const result = await login(input);

    expect(verifyPassword).toHaveBeenCalledWith('stored-hash', 'secret-password');
    expect(result.accessToken).toBe('jwt-token');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a wrong password with 401', async () => {
    findByEmail.mockResolvedValue(user);
    verifyPassword.mockResolvedValue(false);

    await expect(login(input)).rejects.toMatchObject({ statusCode: 401 });
    expect(signToken).not.toHaveBeenCalled();
  });

  it('gives the same 401 for an unknown email, and still runs a verify', async () => {
    findByEmail.mockResolvedValue(null);
    verifyPassword.mockResolvedValue(false);

    const unknownEmail = await login(input).catch((err) => err);
    findByEmail.mockResolvedValue(user);
    const wrongPassword = await login(input).catch((err) => err);

    expect(unknownEmail.statusCode).toBe(401);
    expect(unknownEmail.message).toBe(wrongPassword.message);
    expect(verifyPassword).toHaveBeenCalledTimes(2);
  });
});

describe('logout', () => {
  it('revokes the refresh token and denylists the access token', async () => {
    await logout('some-raw', { id: 'u1', jti: 'j1', exp: 2000 });
    expect(revokeRefreshToken).toHaveBeenCalledWith(hashRefreshToken('some-raw'));
    expect(revokeToken).toHaveBeenCalledWith('j1', 2000);
  });

  it('still revokes the refresh token when there is no access token', async () => {
    await logout('some-raw', undefined);
    expect(revokeRefreshToken).toHaveBeenCalledWith(hashRefreshToken('some-raw'));
    expect(revokeToken).not.toHaveBeenCalled();
  });

  it('does nothing without any token', async () => {
    await expect(logout(undefined, undefined)).resolves.toBeUndefined();
    expect(revokeRefreshToken).not.toHaveBeenCalled();
    expect(revokeToken).not.toHaveBeenCalled();
  });
});

describe('logoutAll', () => {
  it('revokes every refresh token and sets the cutoff for the access token lifetime', async () => {
    await logoutAll('u1');
    expect(revokeAllForUser).toHaveBeenCalledWith('u1');
    expect(setTokenCutoff).toHaveBeenCalledWith('u1', 900);
  });
});
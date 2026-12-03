jest.mock('../../modules/api_key_model', () => ({
  findByPrefix: jest.fn(),
  touchLastUsed: jest.fn().mockResolvedValue(),
}));
jest.mock('../../utils/api_key_utils', () => ({
  parseApiKey: jest.fn(() => ({ prefix: 'abc123abc123' })),
  hashApiKey: jest.fn(() => 'hash'),
  hashIsMatch: jest.fn(() => true),
}));
const { findByPrefix } = require('../../modules/api_key_model');
const { requireApiKey } = require('../../middleware/api_key_auth');

const record = (userId) => ({
  id: 1,
  name: 'k',
  prefix: 'abc123abc123',
  keyHash: 'hash',
  revokedAt: null,
  expiresAt: null,
  lastUsedAt: new Date(), // recent, so no lastUsedAt update is triggered
  userId,
});

const run = async () => {
  const req = { get: () => 'bk_anything' };
  const next = jest.fn();
  await requireApiKey(req, {}, next);
  return { req, next };
};

describe('requireApiKey owner', () => {
  it('exposes the owner of a key that belongs to a user', async () => {
    findByPrefix.mockResolvedValue(record('u1'));

    const { req, next } = await run();

    expect(req.apiKey).toEqual({ id: 1, name: 'k', prefix: 'abc123abc123', userId: 'u1' });
    expect(next).toHaveBeenCalledWith();
  });

  it('keeps working for a key with no owner (created by a script)', async () => {
    findByPrefix.mockResolvedValue(record(null));

    const { req } = await run();

    expect(req.apiKey.userId).toBeNull();
  });
});
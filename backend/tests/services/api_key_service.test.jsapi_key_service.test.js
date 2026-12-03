jest.mock('../../modules/api_key_model', () => ({
  createApiKey: jest.fn(),
  listByUser: jest.fn(),
  countActiveByUser: jest.fn(),
  findOwnedByPrefix: jest.fn(),
  revokeOwnedByPrefix: jest.fn(),
}));
jest.mock('../../utils/api_key_utils', () => ({
  generateApiKey: jest.fn(),
  hashApiKey: jest.fn((key) => `hash:${key}`),
}));
const {
  createApiKey,
  listByUser,
  countActiveByUser,
  findOwnedByPrefix,
  revokeOwnedByPrefix,
} = require('../../modules/api_key_model');
const { generateApiKey } = require('../../utils/api_key_utils');
const { createUserKey, listUserKeys, revokeUserKey } = require('../../services/api_key_service');

const NOW = Date.UTC(2026, 0, 1);
const DAY = 24 * 60 * 60 * 1000;
const PREFIX = 'abc123abc123';

describe('api key service', () => {
  let nowSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(NOW);
    countActiveByUser.mockResolvedValue(0);
    generateApiKey.mockReturnValue({ key: 'bk_secretkey', prefix: PREFIX });
  });

  afterEach(() => nowSpy.mockRestore());

  describe('createUserKey', () => {
    it('stores only the hash, sets the owner and expiry, and returns the secret once', async () => {
      createApiKey.mockResolvedValue({
        id: 1,
        name: 'ci',
        prefix: PREFIX,
        keyHash: 'hash:bk_secretkey',
        createdAt: new Date(NOW),
        expiresAt: new Date(NOW + 30 * DAY),
        userId: 'u1',
      });

      const result = await createUserKey('u1', { name: 'ci', expiresInDays: 30 });

      expect(createApiKey).toHaveBeenCalledWith({
        name: 'ci',
        prefix: PREFIX,
        keyHash: 'hash:bk_secretkey',
        expiresAt: new Date(NOW + 30 * DAY),
        userId: 'u1',
      });
      expect(result).toEqual({
        name: 'ci',
        prefix: PREFIX,
        key: 'bk_secretkey',
        createdAt: new Date(NOW),
        expiresAt: new Date(NOW + 30 * DAY),
      });
      expect(result).not.toHaveProperty('keyHash');
    });

    it('refuses a sixth active key with 409 and creates nothing', async () => {
      countActiveByUser.mockResolvedValue(5);

      await expect(createUserKey('u1', { name: 'ci', expiresInDays: 30 })).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(createApiKey).not.toHaveBeenCalled();
    });
  });

  describe('listUserKeys', () => {
    it("returns the user's keys as the model gives them", async () => {
      const items = [{ name: 'ci', prefix: PREFIX, createdAt: new Date(NOW) }];
      listByUser.mockResolvedValue(items);

      expect(await listUserKeys('u1')).toBe(items);
      expect(listByUser).toHaveBeenCalledWith('u1');
    });
  });

  describe('revokeUserKey', () => {
    it('throws 404 for a key that is not found or belongs to someone else', async () => {
      findOwnedByPrefix.mockResolvedValue(null);

      await expect(revokeUserKey('u1', PREFIX)).rejects.toMatchObject({ statusCode: 404 });
      expect(revokeOwnedByPrefix).not.toHaveBeenCalled();
    });

    it('revokes an active key of the user', async () => {
      findOwnedByPrefix.mockResolvedValue({ revokedAt: null });

      await revokeUserKey('u1', PREFIX);

      expect(findOwnedByPrefix).toHaveBeenCalledWith('u1', PREFIX);
      expect(revokeOwnedByPrefix).toHaveBeenCalledWith('u1', PREFIX);
    });

    it('does nothing and does not fail for a key that is already revoked', async () => {
      findOwnedByPrefix.mockResolvedValue({ revokedAt: new Date(NOW) });

      await expect(revokeUserKey('u1', PREFIX)).resolves.toBeUndefined();
      expect(revokeOwnedByPrefix).not.toHaveBeenCalled();
    });
  });
});
jest.mock('../../modules/api_key_model', () => ({
  findByPrefix: jest.fn(),
  touchLastUsed: jest.fn(),
}));
const { findByPrefix, touchLastUsed } = require('../../modules/api_key_model');
const { generateApiKey, hashApiKey } = require('../../utils/api_key_utils');
const { requireApiKey } = require('../../middleware/api_key_auth');
beforeAll(() => {
  process.env.API_KEY_PEPPER = 'test-pepper';
});

describe('requireApiKey', () => {
  let req, res, next, key, prefix, record;

  beforeEach(() => {
    jest.clearAllMocks();
    ({ key, prefix } = generateApiKey());
    record = {
      id: 1, name: 'partner', prefix, keyHash: hashApiKey(key),
      revokedAt: null, expiresAt: null, lastUsedAt: null,
    };
    req = { get: jest.fn().mockReturnValue(key) };
    res = {};
    next = jest.fn();
    touchLastUsed.mockResolvedValue({});
  });

  const expect401 = () =>
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));

  it('rejects a missing header without touching the DB', async () => {
    req.get.mockReturnValue(undefined);
    await requireApiKey(req, res, next);
    expect401();
    expect(findByPrefix).not.toHaveBeenCalled();
  });

  it('rejects a malformed key without touching the DB', async () => {
    req.get.mockReturnValue('bk_garbage');
    await requireApiKey(req, res, next);
    expect401();
    expect(findByPrefix).not.toHaveBeenCalled();
  });

  it('rejects an unknown prefix', async () => {
    findByPrefix.mockResolvedValue(null);
    await requireApiKey(req, res, next);
    expect401();
  });

  it('rejects a right prefix with a wrong secret', async () => {
    req.get.mockReturnValue(`bk_${prefix}_${'0'.repeat(64)}`);
    findByPrefix.mockResolvedValue(record);
    await requireApiKey(req, res, next);
    expect401();
  });

  it('rejects a revoked key', async () => {
    findByPrefix.mockResolvedValue({ ...record, revokedAt: new Date() });
    await requireApiKey(req, res, next);
    expect401();
  });

  it('rejects an expired key', async () => {
    findByPrefix.mockResolvedValue({ ...record, expiresAt: new Date(Date.now() - 1000) });
    await requireApiKey(req, res, next);
    expect401();
  });

  it('accepts a valid key and attaches its identity', async () => {
    findByPrefix.mockResolvedValue(record);
    await requireApiKey(req, res, next);
    expect(next).toHaveBeenCalledWith();
    expect(req.apiKey).toEqual({ id: 1, name: 'partner', prefix });
  });

  it('updates lastUsedAt when null or stale, but not when recent', async () => {
    findByPrefix.mockResolvedValue(record);
    await requireApiKey(req, res, next);
    expect(touchLastUsed).toHaveBeenCalledWith(1);

    touchLastUsed.mockClear();
    findByPrefix.mockResolvedValue({ ...record, lastUsedAt: new Date() });
    await requireApiKey(req, res, next);
    expect(touchLastUsed).not.toHaveBeenCalled();
  });

  it('passes DB failures to the error handler (fail-closed)', async () => {
    const dbError = new Error('db down');
    findByPrefix.mockRejectedValue(dbError);
    await requireApiKey(req, res, next);
    expect(next).toHaveBeenCalledWith(dbError);
  });
});
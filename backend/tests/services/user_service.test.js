jest.mock('../../modules/user_model', () => ({ findById: jest.fn() }));

const { findById } = require('../../modules/user_model');
const { getProfile } = require('../../services/user_services');

describe('getProfile', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns the public user without the hash', async () => {
    findById.mockResolvedValue({
      id: 'u1',
      name: 'Test',
      email: 'a@b.co',
      passwordHash: 'secret-hash',
      createdAt: new Date(),
    });

    const user = await getProfile('u1');

    expect(user.id).toBe('u1');
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('rejects with 401 when the user no longer exists', async () => {
    findById.mockResolvedValue(null);

    await expect(getProfile('u1')).rejects.toMatchObject({ statusCode: 401 });
  });
});
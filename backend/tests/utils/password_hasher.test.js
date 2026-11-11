const { hashPassword,verifyPassword } = require('../../utils/password_hash');

describe('password hasher', () => {
  const password = 'correct horse battery staple';

  beforeAll(() => {
    process.env.ARGON2_MEMORY_KIB = '1024';
    process.env.ARGON2_TIME_COST = '2';
    process.env.ARGON2_PARALLELISM = '1';
  });

  it('produces an argon2id hash that does not contain the password', async () => {
    const hash = await hashPassword(password);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain(password);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hashPassword(password);

    expect(await verifyPassword(hash, password)).toBe(true);
    expect(await verifyPassword(hash, 'wrong password')).toBe(false);
  });

  it('gives a different hash for the same password (random salt)', async () => {
    const first = await hashPassword(password);
    const second = await hashPassword(password);

    expect(first).not.toBe(second);
  });
});
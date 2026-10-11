const { generateApiKey, parseApiKey, hashApiKey, hashIsMatch } = require('../../utils/api_key_utils');
beforeAll(() => {
  process.env.API_KEY_PEPPER = 'test-pepper';
});

describe('api key utils', () => {
  it('generates unique keys in the expected format', () => {
    const a = generateApiKey();
    const b = generateApiKey();
    expect(a.key).toMatch(/^bk_[a-f0-9]{12}_[a-f0-9]{64}$/);
    expect(a.key).not.toBe(b.key);
    expect(a.key.startsWith(`bk_${a.prefix}_`)).toBe(true);
  });

  it('parses a valid key and returns its prefix', () => {
    const { key, prefix } = generateApiKey();
    expect(parseApiKey(key)).toEqual({ prefix });
  });

  it('rejects malformed keys', () => {
    expect(parseApiKey('bk_wrong')).toBeNull();
    expect(parseApiKey('')).toBeNull();
    expect(parseApiKey('x'.repeat(200))).toBeNull();
  });

  it('hashes deterministically without containing the raw key', () => {
    const { key } = generateApiKey();
    expect(hashApiKey(key)).toBe(hashApiKey(key));
    expect(hashApiKey(key)).not.toContain(key);
  });

  it('hashIsMatch compares correctly and tolerates length mismatch', () => {
    const { key } = generateApiKey();
    const h = hashApiKey(key);
    expect(hashIsMatch(h, h)).toBe(true);
    expect(hashIsMatch(h, hashApiKey(key + 'x'))).toBe(false);
    expect(hashIsMatch(h, 'abcd')).toBe(false);
  });
});
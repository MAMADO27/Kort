const { createKeySchema, prefixParamSchema } = require('../../validation/api_key_schemas');

const message = (schema, input) => schema.safeParse(input).error?.issues[0].message;

describe('createKeySchema', () => {
  it('accepts a name and a number of days, and trims the name', () => {
    expect(createKeySchema.parse({ name: '  ci  ', expiresInDays: 90 })).toEqual({
      name: 'ci',
      expiresInDays: 90,
    });
  });

  it('drops unknown fields', () => {
    const result = createKeySchema.parse({ name: 'ci', expiresInDays: 30, userId: 'someone-else' });

    expect(result).not.toHaveProperty('userId');
  });

  it.each([
    [undefined, 'name is required'],
    ['', 'name is required'],
    ['   ', 'name is required'],
    [42, 'name is required'],
    ['x'.repeat(61), 'name must be at most 60 characters'],
  ])('rejects the name %p', (name, expected) => {
    expect(message(createKeySchema, { name, expiresInDays: 30 })).toBe(expected);
  });

  it.each([
    [undefined, 'expiresInDays must be a number'],
    ['30', 'expiresInDays must be a number'],
    [null, 'expiresInDays must be a number'],
    [1.5, 'expiresInDays must be a whole number'],
    [0, 'expiresInDays must be between 1 and 365'],
    [366, 'expiresInDays must be between 1 and 365'],
  ])('rejects expiresInDays = %p', (expiresInDays, expected) => {
    expect(message(createKeySchema, { name: 'ci', expiresInDays })).toBe(expected);
  });
});

describe('prefixParamSchema', () => {
  it('accepts 12 lowercase hex characters', () => {
    expect(prefixParamSchema.safeParse({ prefix: 'abc123abc123' }).success).toBe(true);
  });

  it.each([['ABC123ABC123'], ['abc'], ['g'.repeat(12)], ['a'.repeat(13)], ['']])(
    'rejects %p',
    (prefix) => {
      expect(message(prefixParamSchema, { prefix })).toBe('prefix is not valid');
    }
  );
});
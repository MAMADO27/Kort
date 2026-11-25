const { listQuerySchema,updateUrlSchema,codeParamSchema } = require('../../validation/url_schemas');

describe('listQuerySchema', () => {
  it('uses 20 as the default limit', () => {
    expect(listQuerySchema.parse({}).limit).toBe(20);
  });

  it('coerces the limit from the query string', () => {
    expect(listQuerySchema.parse({ limit: '50' }).limit).toBe(50);
  });

  it.each([['0'], ['101'], ['abc'], ['1.5'], [''], [['1', '2']]])('rejects the limit %p', (limit) => {
    expect(listQuerySchema.safeParse({ limit }).success).toBe(false);
  });

  it('accepts a cursor and drops unknown parameters', () => {
    const result = listQuerySchema.parse({ cursor: 'abc', userId: 'someone-else' });

    expect(result.cursor).toBe('abc');
    expect(result).not.toHaveProperty('userId');
  });

  it('rejects a very long cursor', () => {
    expect(listQuerySchema.safeParse({ cursor: 'x'.repeat(31) }).success).toBe(false);
  });
});

describe('updateUrlSchema', () => {
  const message = (input) => updateUrlSchema.safeParse(input).error?.issues[0].message;

  it('accepts each field alone and both together', () => {
    expect(updateUrlSchema.safeParse({ isActive: false }).success).toBe(true);
    expect(updateUrlSchema.safeParse({ customAlias: 'my-alias' }).success).toBe(true);
    expect(updateUrlSchema.safeParse({ isActive: true, customAlias: 'my-alias' }).success).toBe(true);
  });

  it('accepts null to remove the alias', () => {
    expect(updateUrlSchema.parse({ customAlias: null })).toEqual({ customAlias: null });
  });

  it('rejects an empty body and a body with only unknown fields', () => {
    expect(message({})).toBe('Nothing to update');
    expect(message({ userId: 'someone', shortCode: 'x' })).toBe('Nothing to update');
  });

  it('drops unknown fields next to valid ones', () => {
    expect(updateUrlSchema.parse({ isActive: true, userId: 'x' })).toEqual({ isActive: true });
  });

  it.each([['yes'], [1], [null]])('rejects isActive = %p', (value) => {
    expect(message({ isActive: value })).toBe('isActive must be true or false');
  });

  it.each([['a'], ['has space'], ['x'.repeat(31)], [42]])('rejects customAlias = %p', (value) => {
    expect(message({ customAlias: value })).toBe('customAlias must be 3-30 alphanumeric characters');
  });
});

describe('codeParamSchema', () => {
  it('accepts a normal code and rejects an empty or very long one', () => {
    expect(codeParamSchema.safeParse({ code: 'abc1234' }).success).toBe(true);
    expect(codeParamSchema.safeParse({ code: '' }).success).toBe(false);
    expect(codeParamSchema.safeParse({ code: 'x'.repeat(65) }).success).toBe(false);
  });
});
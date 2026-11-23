const { listQuerySchema } = require('../../validation/url_schemas');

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
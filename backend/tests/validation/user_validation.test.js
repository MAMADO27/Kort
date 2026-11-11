const { registerSchema, loginSchema } = require('../../validation/user_validation');
const valid = { name: '  Mohamed ', email: ' Test@Example.COM ', password: 'correct horse' };
const firstMessage = (schema, input) => schema.safeParse(input).error?.issues[0].message;

describe('registerSchema', () => {
  it('trims the name, normalizes the email and keeps the password as is', () => {
    const result = registerSchema.safeParse({ ...valid, password: '  spaced pass  ' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: 'Mohamed',
      email: 'test@example.com',
      password: '  spaced pass  ',
    });
  });

  it('drops unknown fields such as id or passwordHash', () => {
    const result = registerSchema.safeParse({ ...valid, id: 'x', passwordHash: 'y' });

    expect(result.data).not.toHaveProperty('id');
    expect(result.data).not.toHaveProperty('passwordHash');
  });

  it('rejects a body with a missing field', () => {
    const body = { ...valid };
    delete body.email;

    expect(registerSchema.safeParse(body).success).toBe(false);
  });

  it.each([
    ['name', undefined, 'name is required'],
    ['name', '   ', 'name is required'],
    ['name', 'x'.repeat(101), 'name must be at most 100 characters'],
    ['email', undefined, 'email is required'],
    ['email', 42, 'email is required'],
    ['email', 'not-an-email', 'email is not valid'],
    ['password', undefined, 'password must be 8-128 characters'],
    ['password', 'short', 'password must be 8-128 characters'],
    ['password', 'x'.repeat(129), 'password must be 8-128 characters'],
  ])('rejects %s = %p', (field, value, message) => {
    expect(firstMessage(registerSchema, { ...valid, [field]: value })).toBe(message);
  });
});

describe('loginSchema', () => {
  it('accepts a short password (the policy applies at register only)', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'abc' }).success).toBe(true);
  });

  it('rejects an empty password', () => {
    expect(firstMessage(loginSchema, { email: 'a@b.co', password: '' })).toBe('password is required');
  });
});
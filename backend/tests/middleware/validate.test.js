const { z } = require('zod');
const validate = require('../../middleware/validate');

const schema = z.object({ name: z.string().trim() });

describe('validate', () => {
  it('replaces req.body with the cleaned data', () => {
    const req = { body: { name: '  a  ', extra: 1 } };
    const next = jest.fn();

    validate(schema)(req, {}, next);

    expect(req.body).toEqual({ name: 'a' });
    expect(next).toHaveBeenCalledWith();
  });

  it('passes a 400 error to next when the body is invalid', () => {
    const next = jest.fn();

    validate(schema)({ body: {} }, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('treats a missing body as an empty object', () => {
    const next = jest.fn();

    validate(schema)({}, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('puts a parsed query on req.valid and leaves req.query alone', () => {
  const querySchema = z.object({ limit: z.coerce.number().default(20) });
  const req = { query: { limit: '5' } };
  const next = jest.fn();
  validate(querySchema, 'query')(req, {}, next);
  expect(req.valid).toEqual({ query: { limit: 5 } });
  expect(req.query).toEqual({ limit: '5' });
  expect(next).toHaveBeenCalledWith();
});

it('passes a 400 error for an invalid query', () => {
  const querySchema = z.object({ limit: z.coerce.number().int() });
  const next = jest.fn();
  validate(querySchema, 'query')({ query: { limit: 'abc' } }, {}, next);
  expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
});
});
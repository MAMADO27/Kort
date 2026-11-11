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
});
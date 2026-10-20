const { ApiError } = require('../../errors/api_error');
ApiError.badReq = ApiError.badReq;
const { validateBulkMiddleware } = require('../../middleware/url_validator');

describe('validateBulkMiddleware', () => {
  const run = async (body) => {
    const next = jest.fn();
    await validateBulkMiddleware({ body }, {}, next);
    return next;
  };
  const expect400 = (next) =>
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));

  it('passes a valid list', async () => {
    expect(await run({ urls: ['https://a.com'] })).toHaveBeenCalledWith();
  });

  it('rejects a missing body, missing urls, empty or non-array urls', async () => {
    expect400(await run(undefined));
    expect400(await run({}));
    expect400(await run({ urls: [] }));
    expect400(await run({ urls: 'https://a.com' }));
  });

  it('rejects more urls than the maximum', async () => {
    expect400(await run({ urls: Array(501).fill('https://a.com') }));
  });
});
const { errorHandler, notFoundHandler } = require('../../errors/error_handler');
const { ApiError } = require('../../errors/api_error');

describe('errorHandler', () => {
  let res;

  beforeEach(() => {
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

 it('returns a generic message for a malformed JSON body', () => {
  const err = Object.assign(new SyntaxError('Unexpected token } in JSON'), {
    type: 'entity.parse.failed',
    statusCode: 400,
  });

  errorHandler(err, { method: 'POST', path: '/x' }, res, jest.fn());
  expect(res.status).toHaveBeenCalledWith(400);
  expect(res.json).toHaveBeenCalledWith({ error: 'Invalid JSON body' });
});

it('logs only the name and message of a server error, not the whole object', () => {
  errorHandler(new Error('boom'), { method: 'GET', path: '/x' }, res, jest.fn());
  expect(console.error).toHaveBeenCalledWith('GET /x -> Error: boom');
});
});

describe('notFoundHandler', () => {
  it('passes a 404 ApiError to next', () => {
    const next = jest.fn();
    notFoundHandler({}, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });
});

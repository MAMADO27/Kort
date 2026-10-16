const { errorHandler, notFoundHandler } = require('../../errors/error_handler');
const { ApiError } = require('../../errors/api_error');

describe('errorHandler', () => {
  let res;

  beforeEach(() => {
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('shows the message for client errors', () => {
    errorHandler(ApiError.conflict('Alias already taken'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'Alias already taken' });
  });

  it('hides details for unexpected errors', () => {
    errorHandler(new Error('relation "api_keys" does not exist'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal Server Error' });
  });
});

describe('notFoundHandler', () => {
  it('passes a 404 ApiError to next', () => {
    const next = jest.fn();
    notFoundHandler({}, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });
});

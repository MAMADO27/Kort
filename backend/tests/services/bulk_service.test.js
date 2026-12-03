jest.mock('../../validation/url_validation', () => ({ checkUrl: jest.fn() }));
jest.mock('../../utils/code_generator', () => ({ generateCode: jest.fn() }));
jest.mock('../../modules/urls_model', () => ({ createBulkUrl: jest.fn() }));
const { ApiError } = require('../../errors/api_error');
const { checkUrl } = require('../../validation/url_validation');
const { generateCode } = require('../../utils/code_generator');
const { createBulkUrl } = require('../../modules/urls_model');
const { bulkShorten } = require('../../services/bulk_services');

describe('bulkShorten', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    let n = 0;
    generateCode.mockImplementation(() => `code${n++}`);
    createBulkUrl.mockImplementation(async (rows) => rows);
    checkUrl.mockImplementation(async (value) => {
      if (value === 'bad') throw ApiError.badReq('Invalid URL format');
      return value;
    });
  });

  it('returns results in input order, mixing created and failed items', async () => {
    const results = await bulkShorten(['https://a.com', 'bad', 'https://b.com']);

    expect(results).toEqual([
      { index: 0, status: 'created', code: 'code0' },
      { index: 1, status: 'failed', error: 'Invalid URL format' },
      { index: 2, status: 'created', code: 'code1' },
    ]);
    expect(createBulkUrl).toHaveBeenCalledWith([
      { longUrl: 'https://a.com', shortCode: 'code0' },
      { longUrl: 'https://b.com', shortCode: 'code1' },
    ]);
  });

  it('inserts all valid urls with a single query', async () => {
    const urls = Array.from({ length: 50 }, (_, i) => `https://example.com/${i}`);

    await bulkShorten(urls);

    expect(createBulkUrl).toHaveBeenCalledTimes(1);
    expect(createBulkUrl.mock.calls[0][0]).toHaveLength(50);
  });

  it('matches inserted rows by code, not by position', async () => {
    createBulkUrl.mockImplementation(async (rows) => [...rows].reverse());

    const results = await bulkShorten(['https://a.com', 'https://b.com']);

    expect(results).toEqual([
      { index: 0, status: 'created', code: 'code0' },
      { index: 1, status: 'created', code: 'code1' },
    ]);
  });

  it('does not touch the database when every url is invalid', async () => {
    const results = await bulkShorten(['bad', 'bad']);

    expect(results.every((r) => r.status === 'failed')).toBe(true);
    expect(createBulkUrl).not.toHaveBeenCalled();
  });

  it('reports a failure for a row the database skipped', async () => {
    createBulkUrl.mockResolvedValue([]);

    const results = await bulkShorten(['https://a.com']);

    expect(results[0].status).toBe('failed');
  });

  it('does not hide unexpected errors as failed urls', async () => {
    checkUrl.mockRejectedValue(new Error('boom'));

    await expect(bulkShorten(['https://a.com'])).rejects.toThrow('boom');
  });
  
  it('stores the owner on every created link when a user id is given', async () => {
  await bulkShorten(['https://a.com', 'https://b.com'], 'u1');
  expect(createBulkUrl).toHaveBeenCalledWith([
    { longUrl: 'https://a.com', shortCode: 'code0', userId: 'u1' },
    { longUrl: 'https://b.com', shortCode: 'code1', userId: 'u1' },
  ]);
});
});
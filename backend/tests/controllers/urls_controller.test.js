const request = require('supertest');
const express = require('express');

const { ApiError } = require('../../errors/api_error');
ApiError.badReq = ApiError.badReq;

jest.mock('../../services/url_service', () => ({
  shortenUrl: jest.fn(),
  getOriginalUrl: jest.fn(),
  getUserUrls: jest.fn(),
  updateShortUrl: jest.fn(),
  deleteShortUrl: jest.fn(),
}));
jest.mock('../../services/click_service', () => ({
  recordClick: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../services/bulk_services', () => ({ bulkShorten: jest.fn() }));
const { bulkShorten } = require('../../services/bulk_services');
const { shortenUrl, getOriginalUrl, getUserUrls,updateShortUrl,deleteShortUrl } = require('../../services/url_service');
const { recordClick } = require('../../services/click_service');
const { createShortUrl, redirectToOriginalUrl,createBulkUrl,listMyUrls,updateUrl,deleteUrl  } = require('../../controllers/url_controller');
const { validateShortUrl,validateBulkMiddleware } = require('../../middleware/url_validator');

const app = express();
app.use(express.json());
app.post('/api/shorten', validateShortUrl, createShortUrl);
app.post('/api/shorten/bulk', validateBulkMiddleware, createBulkUrl);
app.get('/:shortCode', redirectToOriginalUrl); 
app.use((err, req, res, next) => {
  res.status(err.statusCode || 500).json({ error: err.message });
});

describe('POST /api/shorten', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BASE_URL = 'http://localhost:3000';
  });

  it('rejects an invalid URL with 400', async () => {
    const res = await request(app).post('/api/shorten').send({ url: 'not-a-url' });

    expect(res.status).toBe(400);
    expect(shortenUrl).not.toHaveBeenCalled();
  });

  it('returns 201 with shortUrl and code for a valid URL', async () => {
    shortenUrl.mockResolvedValue({ shortCode: 'abc1234' });

    const res = await request(app).post('/api/shorten').send({ url: 'https://example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      shortUrl: 'http://localhost:3000/abc1234',
      code: 'abc1234',
    });
  });

  it('propagates a 409 conflict from the Service', async () => {
    const err = new Error('Alias already taken');
    err.statusCode = 409;
    shortenUrl.mockRejectedValue(err);

    const res = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://example.com', customAlias: 'taken' });

    expect(res.status).toBe(409);
  });
});

describe('GET /:shortCode', () => {
  it('redirects with 302 to the long URL', async () => {
    getOriginalUrl.mockResolvedValue({ id: 42, longUrl: 'https://example.com' });

    const res = await request(app)
      .get('/abc1234')
      .set('User-Agent', 'jest-test-agent');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://example.com');
    expect(recordClick).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ userAgent: expect.any(String) }),
    );
  });

  it('returns 404 for an unknown code', async () => {
    const err = new Error('Short URL not found');
    err.statusCode = 404;
    getOriginalUrl.mockRejectedValue(err);

    const res = await request(app).get('/doesnotexist');
    expect(res.status).toBe(404);
  });

  it('returns 410 for a disabled or expired link', async () => {
    const err = new Error('This link has been disabled');
    err.statusCode = 410;
    getOriginalUrl.mockRejectedValue(err);

    const res = await request(app).get('/abc1234');
    expect(res.status).toBe(410);
  });
});

describe('POST /api/shorten/bulk', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BASE_URL = 'http://localhost:3000';
  });

  it('returns 201 with per-item results and counts', async () => {
    bulkShorten.mockResolvedValue([
      { index: 0, status: 'created', code: 'abc1234' },
      { index: 1, status: 'failed', error: 'Invalid URL format' },
    ]);

    const res = await request(app)
      .post('/api/shorten/bulk')
      .send({ urls: ['https://a.com', 'bad'] });

    expect(bulkShorten).toHaveBeenCalledWith(['https://a.com', 'bad']);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      created: 1,
      failed: 1,
      result: [
        { index: 0, status: 'created', code: 'abc1234' },
        { index: 1, status: 'failed', error: 'Invalid URL format' },
      ],
       total: 2,
    });
  });

  it('returns 400 when nothing could be created', async () => {
    bulkShorten.mockResolvedValue([{ index: 0, status: 'failed', error: 'Invalid URL format' }]);

    const res = await request(app).post('/api/shorten/bulk').send({ urls: ['bad'] });

    expect(res.status).toBe(400);
    expect(res.body.created).toBe(0);
  });

  it('rejects a missing urls array before reaching the service', async () => {
    const res = await request(app).post('/api/shorten/bulk').send({});

    expect(res.status).toBe(400);
    expect(bulkShorten).not.toHaveBeenCalled();
  });
});

describe('getUserUrls', () => {
  it('maps rows to the public shape and hides internal fields', async () => {
    process.env.BASE_URL = 'http://localhost:3000';
    getUserUrls.mockResolvedValue({
      items: [
        {
          id: 5,
          shortCode: 'abc1234',
          customAlias: 'promo',
          longUrl: 'https://a.com',
          isActive: true,
          expiresAt: null,
          createdAt: new Date(0),
          userId: 'u1',
          _count: { clicks: 3 },
        },
      ],
      nextCursor: 'next',
    });
    const req = { user: { id: 'u1' }, valid: { query: { limit: 20 } } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    await listMyUrls(req, res, jest.fn());
    expect(getUserUrls).toHaveBeenCalledWith('u1', { limit: 20 });
    const body = res.json.mock.calls[0][0];
    expect(body.nextCursor).toBe('next');
    expect(body.items[0]).toEqual({
      code: 'abc1234',
      customAlias: 'promo',
      shortUrl: 'http://localhost:3000/promo',
      longUrl: 'https://a.com',
      isActive: true,
      expiresAt: null,
      createdAt: new Date(0),
      clickCount: 3,
    });
  });
});

describe('updateUrl and deleteUrl', () => {
  it('updateUrl passes the user, the code and the cleaned body, and returns the public shape', async () => {
    updateShortUrl.mockResolvedValue({
      id: 5,
      shortCode: 'abc1234',
      customAlias: null,
      longUrl: 'https://a.com',
      isActive: false,
      expiresAt: null,
      createdAt: new Date(0),
      userId: 'u1',
      _count: { clicks: 2 },
    });
    const req = { user: { id: 'u1' }, valid: { params: { code: 'abc1234' } }, body: { isActive: false } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    await updateUrl(req, res, jest.fn());

    expect(updateShortUrl).toHaveBeenCalledWith('u1', 'abc1234', { isActive: false });
    expect(res.status).toHaveBeenCalledWith(200);
    const body = res.json.mock.calls[0][0];
    expect(body).not.toHaveProperty('id');
    expect(body).not.toHaveProperty('userId');
    expect(body.clickCount).toBe(2);
  });

  it('deleteUrl answers 204', async () => {
    const req = { user: { id: 'u1' }, valid: { params: { code: 'abc1234' } } };
    const res = { status: jest.fn().mockReturnThis(), end: jest.fn() };

    await deleteUrl(req, res, jest.fn());

    expect(deleteShortUrl).toHaveBeenCalledWith('u1', 'abc1234');
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalled();
  });
});
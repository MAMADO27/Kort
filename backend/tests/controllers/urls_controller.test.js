const request = require('supertest');
const express = require('express');

jest.mock('../../services/url_service', () => ({shortenUrl: jest.fn(),}));
const { shortenUrl } = require('../../services/url_service');
const { validateShortUrl } = require('../../middleware/url validator');
const { createShortUrl } = require('../../controllers/url_controller');

const app = express();
app.use(express.json());
app.post('/api/shorten', validateShortUrl, createShortUrl);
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
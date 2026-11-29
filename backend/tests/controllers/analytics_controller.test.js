
const request = require('supertest');
const express = require('express');

jest.mock('../../services/analytics_service', () => ({
    getAnalytics: jest.fn(),
}));

const { getAnalytics } = require('../../services/analytics_service');
const { getUrlAnalytics } = require('../../controllers/analytics_controller');

const app = express();

app.get('/api/analytics/:code', getUrlAnalytics);

app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
});

describe('GET /api/analytics/:code', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns 404 when the code does not exist', async () => {
        const err = new Error('Short URL not found');
        err.statusCode = 404;
        getAnalytics.mockRejectedValue(err);
        const res = await request(app).get('/api/analytics/missing');
        expect(res.status).toBe(404);
        expect(getAnalytics).toHaveBeenCalledWith('missing', undefined);
    });

    it('returns 200 with analytics data', async () => {
        getAnalytics.mockResolvedValue({totalClicks: 5,clicksByDay: [],countries: [],devices: [],browsers: []});

        const res = await request(app).get('/api/analytics/abc1234');
        expect(res.status).toBe(200);
        expect(res.body.totalClicks).toBe(5);
        expect(getAnalytics).toHaveBeenCalledWith('abc1234', undefined);
    });
});

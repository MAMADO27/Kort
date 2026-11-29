jest.mock('../../config/queue_client', () => ({
  clickQueue: { add: jest.fn() },
}));
const { clickQueue } = require('../../config/queue_client');
const { recordClick } = require('../../services/click_service');

describe('recordClick', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('enqueues a click job with urlId and metadata', async () => {
    await recordClick(1, {
      ip: '1.2.3.4',
      userAgent: 'test-agent',
      referrer: 'https://google.com',
    });

    expect(clickQueue.add).toHaveBeenCalledWith(
      'record-click',
      { urlId: 1, ip: '1.2.3.0', userAgent: 'test-agent', referrer: 'https://google.com' },
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 } }
    );
  });
});
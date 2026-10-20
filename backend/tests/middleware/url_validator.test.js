jest.mock('../../utils/dns_utils', () => ({ resolveHostname: jest.fn() }));
jest.mock('../../utils/ip_utils', () => ({ isPrivateOrReservedIP: jest.fn() }));
const { ApiError } = require('../../errors/api_error');
ApiError.badReq = ApiError.badReq;
const { resolveHostname } = require('../../utils/dns_utils');
const { isPrivateOrReservedIP } = require('../../utils/ip_utils');
const { validateShortUrl,validateBulkMiddleware } = require('../../middleware/url_validator');

describe('validateShortUrl — SSRF protection', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.MAX_URL_LENGTH = '2048';
    res = {};
    next = jest.fn();
  });

  it('rejects localhost explicitly, without hitting DNS', async () => {
    req = { body: { url: 'http://localhost:3000' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(resolveHostname).not.toHaveBeenCalled();
  });

  it('rejects when the hostname itself is a private IP (short-circuits before DNS)', async () => {
    isPrivateOrReservedIP.mockReturnValue(true);
    req = { body: { url: 'http://169.254.169.254' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(resolveHostname).not.toHaveBeenCalled();
  });

  it('rejects a domain that resolves to a private IP', async () => {
    isPrivateOrReservedIP.mockImplementation((v) => v === '192.168.1.5');
    resolveHostname.mockResolvedValue(['192.168.1.5']);
    req = { body: { url: 'http://internal-looking-domain.com' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('allows a normal public URL', async () => {
    isPrivateOrReservedIP.mockReturnValue(false);
    resolveHostname.mockResolvedValue(['93.184.216.34']);
    req = { body: { url: 'https://example.com' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects when DNS resolution fails entirely', async () => {
    isPrivateOrReservedIP.mockReturnValue(false);
    resolveHostname.mockResolvedValue([]);
    req = { body: { url: 'https://does-not-exist-xyz.com' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('rejects embedded credentials in the URL', async () => {
    req = { body: { url: 'https://user:pass@example.com' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });

  it('rejects non-http(s) schemes', async () => {
    req = { body: { url: 'file:///etc/passwd' } };
    await validateShortUrl(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
});
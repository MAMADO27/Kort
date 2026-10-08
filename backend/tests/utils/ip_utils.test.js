const { isPrivateOrReservedIP } = require('../../utils/ip_utils');

describe('isPrivateOrReservedIP', () => {
  it('blocks loopback (127.0.0.1)', () => {
    expect(isPrivateOrReservedIP('127.0.0.1')).toBe(true);
  });

  it('blocks private ranges (10.x, 192.168.x)', () => {
    expect(isPrivateOrReservedIP('10.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIP('192.168.1.1')).toBe(true);
  });

  it('blocks the cloud metadata IP (169.254.169.254)', () => {
    expect(isPrivateOrReservedIP('169.254.169.254')).toBe(true);
  });

  it('allows a normal public IP', () => {
    expect(isPrivateOrReservedIP('93.184.216.34')).toBe(false);
  });
});
const { validateBulkUrl } = require('../../validation/url_validation');

const catchError = (fn) => {
  try {
    fn();
  } catch (err) {
    return err;
  }
};

describe('validateBulkUrl', () => {
  it('accepts a non-empty array', () => {
    expect(() => validateBulkUrl(['https://a.com'])).not.toThrow();
  });

  it.each([[undefined], [null], ['https://a.com'], [{}], [[]]])('rejects %p', (value) => {
    expect(catchError(() => validateBulkUrl(value))).toMatchObject({ statusCode: 400 });
  });

  it('rejects more urls than the maximum', () => {
    const urls = Array(501).fill('https://a.com');
    expect(catchError(() => validateBulkUrl(urls))).toMatchObject({ statusCode: 400 });
  });
});
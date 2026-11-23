const { encodeCursor, decodeCursor } = require('../../utils/cursor');

describe('cursor', () => {
  describe('encodeCursor', () => {
    it.each([ 0, -5,2147483648,1.5,NaN,Infinity,'42',null,undefined,])('rejects invalid ID: %p', (id) => {
      expect(() => encodeCursor(id)).toThrow(TypeError);
    });

    it('encodes a valid ID', () => {
      expect(encodeCursor(42)).toBe('NDI');
    });
  });

  describe('decodeCursor', () => {
    it.each([
      [encodeCursor(42), 42],
      [encodeCursor(2147483647), 2147483647],
      [encodeCursor(1), 1],
    ])('decodes a valid cursor', (cursor, expected) => {
      expect(decodeCursor(cursor)).toBe(expected);
    });
    it.each([null, undefined,42,
      '',
      '!!!',
      'abc!','MTIzNDU2Nzg5MDEyMw','MDAwMDAwMDAwMDAx','LTE','MS4y','NDI=',])('rejects invalid cursor: %p', (cursor) => {
      expect(decodeCursor(cursor)).toBeNull();
    });
  });
});
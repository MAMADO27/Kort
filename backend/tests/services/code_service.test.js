jest.mock('../../modules/urls_model', () => ({ findByShortCode: jest.fn() }));
jest.mock('../../utils/code_generator', () => ({ generateCode: jest.fn() }));
const { findByShortCode } = require('../../modules/urls_model');
const { generateCode } = require('../../utils/code_generator');
const { createUniqueCode } = require('../../services/code_service');

describe('createUniqueCode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the first code when it is free', async () => {
    generateCode.mockReturnValue('code1');
    findByShortCode.mockResolvedValue(null);

    expect(await createUniqueCode()).toBe('code1');
  });

  it('generates again when the code is already used', async () => {
    generateCode.mockReturnValueOnce('taken').mockReturnValueOnce('free');
    findByShortCode.mockResolvedValueOnce({ shortCode: 'taken' }).mockResolvedValueOnce(null);

    expect(await createUniqueCode()).toBe('free');
    expect(findByShortCode).toHaveBeenCalledTimes(2);
  });
});
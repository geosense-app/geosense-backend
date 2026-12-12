import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { ApiExceptionFilter } from './api-exception.filter.js';

describe('ApiExceptionFilter', () => {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('formats HTTP errors without returning exception details', () => {
    const filter = new ApiExceptionFilter();
    filter.catch(new BadRequestException('private input detail'), host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_REQUEST',
        message: 'Permintaan tidak valid.',
      },
    });
    expect(JSON.stringify(response.json.mock.calls[0][0])).not.toContain(
      'private input detail',
    );
  });

  it('hides unknown internal errors', () => {
    const filter = new ApiExceptionFilter();
    filter.catch(new Error('secret token'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Terjadi kesalahan internal.',
      },
    });
    expect(JSON.stringify(response.json.mock.calls[0][0])).not.toContain(
      'secret token',
    );
  });
});

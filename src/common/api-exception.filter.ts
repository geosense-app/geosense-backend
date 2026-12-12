import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Response } from 'express';

const SAFE_ERRORS: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'Permintaan tidak valid.' },
  401: { code: 'UNAUTHORIZED', message: 'Autentikasi diperlukan.' },
  403: { code: 'FORBIDDEN', message: 'Akses ditolak.' },
  404: { code: 'NOT_FOUND', message: 'Resource tidak ditemukan.' },
  429: {
    code: 'TOO_MANY_REQUESTS',
    message: 'Terlalu banyak permintaan. Silakan coba lagi nanti.',
  },
  503: {
    code: 'SERVICE_UNAVAILABLE',
    message: 'Layanan sementara tidak tersedia.',
  },
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;
    const safeError = SAFE_ERRORS[status] ?? {
      code: status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR',
      message:
        status >= 500
          ? 'Terjadi kesalahan internal.'
          : 'Permintaan tidak dapat diproses.',
    };

    response.status(status).json({ error: safeError });
  }
}

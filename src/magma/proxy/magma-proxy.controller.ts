import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { MagmaHttpService } from '../http/magma-http.service.js';

/**
 * Passthrough ber-whitelist ke /api/v2/** milik MAGMA.
 *   GET /magma/v2/<apa-saja>?x=y  ->  GET {MAGMA_BASE_URL}/api/v2/<apa-saja>?x=y
 * Token ditambahkan di server, respons di-cache (min 3 detik).
 * Hanya prefix /api/v2/ yang dapat diakses (bukan open proxy).
 */
@Controller('magma/v2')
export class MagmaProxyController {
  constructor(private readonly magma: MagmaHttpService) {}

  @Get('*path')
  forward(
    @Param('path') segments: string | string[],
    @Query() query: Record<string, string>,
  ) {
    const parts = (Array.isArray(segments) ? segments : [segments]).filter(Boolean);
    if (!parts.length || parts.some((p) => p === '..' || p === '.' || p.includes('\\'))) {
      throw new BadRequestException('Path tidak valid.');
    }
    return this.magma.get(`/api/v2/${parts.map(encodeURIComponent).join('/')}`, { query });
  }
}

import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { WmsService } from './wms.service.js';

@Controller('geospatial/map-layer/wms')
export class WmsController {
  constructor(private readonly service: WmsService) {}

  /**
   * Gunakan sebagai URL tile layer klien peta (Leaflet L.tileLayer.wms / Mapbox raster).
   * Wajib: version=1.1.1, srs, tiled=true, bbox selaras grid tile.
   */
  @Get()
  async wms(@Query() query: Record<string, unknown>, @Res() res: Response) {
    const upstream = await this.service.proxy(query);
    res
      .status(upstream.status)
      .set({
        'Content-Type': upstream.contentType,
        'Cache-Control': this.service.isCacheable(query) ? 'public, max-age=3600' : 'no-store',
      })
      .send(upstream.data);
  }
}

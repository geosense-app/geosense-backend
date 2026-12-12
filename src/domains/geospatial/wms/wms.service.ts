import { BadRequestException, Injectable } from '@nestjs/common';
import { MagmaHttpService, MagmaRawResponse } from '../../../magma/http/magma-http.service.js';
import { GEOSPATIAL_ENDPOINTS as EP } from '../geospatial.endpoints.js';

type RawQuery = Record<string, unknown>;

@Injectable()
export class WmsService {
  constructor(private readonly magma: MagmaHttpService) {}

  /**
   * Passthrough WMS (GetMap / GetFeatureInfo / GetLegendGraphic).
   * Query diteruskan apa adanya; tanpa ttlMs sehingga tidak di-cache di server
   * (upstream GeoWebCache sudah meng-cache GetMap/GetLegendGraphic 1 jam).
   */
  proxy(raw: RawQuery): Promise<MagmaRawResponse> {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string') query[k] = v;
      else if (Array.isArray(v) && typeof v[0] === 'string') query[k] = v[0];
    }
    if (!query.request && !query.REQUEST) {
      throw new BadRequestException(
        'Parameter "request" wajib (GetMap, GetFeatureInfo, GetLegendGraphic)',
      );
    }
    return this.magma.getRaw(EP.wms, {
      auth: false,
      query,
      accept: 'image/*,application/json,text/*,*/*',
    });
  }

  /** GetMap & GetLegendGraphic boleh di-cache klien; GetFeatureInfo tidak. */
  isCacheable(raw: RawQuery): boolean {
    const req = String(raw.request ?? raw.REQUEST ?? '').toLowerCase();
    return req === 'getmap' || req === 'getlegendgraphic';
  }
}

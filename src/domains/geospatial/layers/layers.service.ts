import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { GEOSPATIAL_ENDPOINTS as EP, GEOSPATIAL_TTL as TTL } from '../geospatial.endpoints.js';
import type { MapLayerList, Wrapped } from '../geospatial.types.js';

@Injectable()
export class LayersService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Workspace GeoServer yang diizinkan. `layers` selalu kosong di endpoint publik. */
  list() {
    return this.magma.get<Wrapped<MapLayerList>>(EP.layers, { auth: false, ttlMs: TTL.layers });
  }
}

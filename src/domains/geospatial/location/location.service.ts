import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { GEOSPATIAL_ENDPOINTS as EP, GEOSPATIAL_TTL as TTL } from '../geospatial.endpoints.js';
import type { GeohazardLocation, Wrapped } from '../geospatial.types.js';
import type { MyLocationQueryDto } from './location.dto.js';

@Injectable()
export class LocationService {
  constructor(private readonly magma: MagmaHttpService) {}

  /** Point-in-polygon: wilayah administratif + zona bahaya untuk satu koordinat. */
  myLocation(q: MyLocationQueryDto) {
    return this.magma.get<Wrapped<GeohazardLocation>>(EP.myLocation, {
      auth: false,
      // Dibulatkan 5 desimal (~1 m) agar cache hit lebih sering.
      query: { lat: q.lat.toFixed(5), lng: q.lng.toFixed(5) },
      ttlMs: TTL.myLocation,
    });
  }
}

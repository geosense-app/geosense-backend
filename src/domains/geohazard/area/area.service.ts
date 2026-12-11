import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { AREA_ENDPOINTS as EP, AREA_TTL } from './area.endpoints.js';
import { AreaItem } from './area.types.js';
import { Wrapped } from '../common/geohazard.types.js';

@Injectable()
export class AreaService {
  constructor(private readonly magma: MagmaHttpService) {}

  provinces() {
    return this.magma.get<Wrapped<AreaItem[]>>(EP.provinces, { ttlMs: AREA_TTL });
  }

  /** Provinsi tidak dikenal -> MAGMA mengembalikan daftar kosong. */
  cities(provinceId: string) {
    return this.magma.get<Wrapped<AreaItem[]>>(EP.cities(provinceId), { ttlMs: AREA_TTL });
  }

  districts(cityId: string) {
    return this.magma.get<Wrapped<AreaItem[]>>(EP.districts(cityId), { ttlMs: AREA_TTL });
  }
}

import { Injectable } from '@nestjs/common';
import { EarthquakeService } from '../earthquake/earthquake.service.js';
import { GroundMovementService } from '../ground-movement/ground-movement.service.js';
import { VarService } from '../volcano/var/var.service.js';
import { NEARBY_DISCLAIMER, NEARBY_SOURCE, NearbyCriteria } from '../common/geohazard.types.js';
import { NearbyQueryDto } from './nearby.dto.js';
import { HazardKey, NearbyResponse } from './nearby.types.js';

@Injectable()
export class NearbyService {
  constructor(
    private readonly quakes: EarthquakeService,
    private readonly groundMovements: GroundMovementService,
    private readonly volcanoes: VarService,
  ) {}

  async nearby(q: NearbyQueryDto): Promise<NearbyResponse> {
    const c: NearbyCriteria = {
      lat: q.lat,
      lng: q.lng,
      now: Date.now(),
      quake: { radiusKm: q.radius_km ?? 300, maxAgeHours: q.max_age_hours ?? 6 },
      groundMovement: { radiusKm: q.gm_radius_km ?? 50, maxAgeHours: q.gm_max_age_hours ?? 72 },
      volcano: { radiusKm: q.volcano_radius_km ?? 100, minStatus: q.volcano_min_status ?? 2 },
    };

    // Ketiga sumber independen: satu gagal tidak menggagalkan yang lain.
    const [eq, gm, vo] = await Promise.allSettled([
      this.quakes.nearbyEvents(c),
      this.groundMovements.nearbyEvents(c),
      this.volcanoes.nearbyEvents(c),
    ]);
    if (eq.status === 'rejected' && gm.status === 'rejected' && vo.status === 'rejected') {
      throw eq.reason;
    }

    const unavailable: HazardKey[] = [];
    if (eq.status === 'rejected') unavailable.push('gempa_bumi');
    if (gm.status === 'rejected') unavailable.push('gerakan_tanah');
    if (vo.status === 'rejected') unavailable.push('gunung_api');

    const gempa_bumi = eq.status === 'fulfilled' ? eq.value : [];
    const gerakan_tanah = gm.status === 'fulfilled' ? gm.value : [];
    const gunung_api = vo.status === 'fulfilled' ? vo.value : [];
    const { now, ...query } = c;

    return {
      source: NEARBY_SOURCE,
      disclaimer: NEARBY_DISCLAIMER,
      generated_at: new Date(now).toISOString(),
      query,
      has_alert: gempa_bumi.length + gerakan_tanah.length + gunung_api.length > 0,
      unavailable,
      gempa_bumi,
      gerakan_tanah,
      gunung_api,
    };
  }



}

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

  // async nearby(q: NearbyQueryDto): Promise<NearbyResponse> {
  //   const c: NearbyCriteria = {
  //     lat: q.lat,
  //     lng: q.lng,
  //     now: Date.now(),
  //     quake: { radiusKm: q.radius_km ?? 300, maxAgeHours: q.max_age_hours ?? 6 },
  //     groundMovement: { radiusKm: q.gm_radius_km ?? 50, maxAgeHours: q.gm_max_age_hours ?? 72 },
  //     volcano: { radiusKm: q.volcano_radius_km ?? 100, minStatus: q.volcano_min_status ?? 2 },
  //   };

  //   // Ketiga sumber independen: satu gagal tidak menggagalkan yang lain.
  //   const [eq, gm, vo] = await Promise.allSettled([
  //     this.quakes.nearbyEvents(c),
  //     this.groundMovements.nearbyEvents(c),
  //     this.volcanoes.nearbyEvents(c),
  //   ]);
  //   if (eq.status === 'rejected' && gm.status === 'rejected' && vo.status === 'rejected') {
  //     throw eq.reason;
  //   }

  //   const unavailable: HazardKey[] = [];
  //   if (eq.status === 'rejected') unavailable.push('gempa_bumi');
  //   if (gm.status === 'rejected') unavailable.push('gerakan_tanah');
  //   if (vo.status === 'rejected') unavailable.push('gunung_api');

  //   const gempa_bumi = eq.status === 'fulfilled' ? eq.value : [];
  //   const gerakan_tanah = gm.status === 'fulfilled' ? gm.value : [];
  //   const gunung_api = vo.status === 'fulfilled' ? vo.value : [];
  //   const { now, ...query } = c;

  //   return {
  //     source: NEARBY_SOURCE,
  //     disclaimer: NEARBY_DISCLAIMER,
  //     generated_at: new Date(now).toISOString(),
  //     query,
  //     has_alert: gempa_bumi.length + gerakan_tanah.length + gunung_api.length > 0,
  //     unavailable,
  //     gempa_bumi,
  //     gerakan_tanah,
  //     gunung_api,
  //   };
  // }


async nearby(q: NearbyQueryDto): Promise<NearbyResponse> {
  const now = Date.now();

  const lat = q.lat;
  const lng = q.lng;

  // MOCK DISASTER: hanya untuk testing halaman Guard Flutter.
  // Koordinat kejadian menggunakan koordinat Bandung.
  const disasterLat = -6.905615888347056;
  const disasterLng = 107.71668297657034;

  const { now: _now, ...query } = {
    lat,
    lng,
    now,
    quake: {
      radiusKm: q.radius_km ?? 300,
      maxAgeHours: q.max_age_hours ?? 6,
    },
    groundMovement: {
      radiusKm: q.gm_radius_km ?? 50,
      maxAgeHours: q.gm_max_age_hours ?? 72,
    },
    volcano: {
      radiusKm: q.volcano_radius_km ?? 100,
      minStatus: q.volcano_min_status ?? 2,
    },
  };

  return {
    source: 'MAGMA Indonesia, PVMBG',
    disclaimer:
      'SIMULASI BENCANA UNTUK PENGUJIAN APLIKASI. Bukan peringatan resmi PVMBG.',

    generated_at: new Date(now).toISOString(),

    query,

    has_alert: true,
    unavailable: [],

    gempa_bumi: [
      {
        id: 'MOCK-EQ-2026-001',
        dedupe_key: 'MOCK-EQ-2026-001',
        judul: 'Gempa Bumi Magnitudo 5.8 - Simulasi Pengujian',
        magnitude: 5.8,
        kedalaman: 10,
        latitude: disasterLat,
        longitude: disasterLng,
        lokasi: 'Jawa Barat',
        kota_terdekat: 'Bandung',
        local_datetime: '2026-12-13 16:30:00',
        time_zone: 'WIB',
        intensitas: 'IV MMI',
        berpotensi_tsunami: false,
        url: 'https://magma.esdm.go.id/',
        distance_km: 0,
        age_minutes: 0,
        notification: {
          level: 'tinggi',
          title: 'PERINGATAN BENCANA! Gempa Bumi Magnitudo 5.8',
          body:
            'Simulasi gempa bumi terdeteksi di wilayah Bandung, Jawa Barat. Segera periksa kondisi sekitar dan ikuti arahan keselamatan.',
        },
      },
    ],

    gerakan_tanah: [],
    gunung_api: [],
  };
}

}

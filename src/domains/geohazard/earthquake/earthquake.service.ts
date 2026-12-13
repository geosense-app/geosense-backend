import { Injectable } from '@nestjs/common';
import { MagmaHttpService } from '../../../magma/http/magma-http.service.js';
import { EARTHQUAKE_ENDPOINTS as EP, EARTHQUAKE_TTL as TTL } from './earthquake.endpoints.js';
import {
  EarthquakeStudy,
  NearbyEarthquake,
  NearbyEarthquakeResponse,
} from './earthquake.types.js';
import { NearbyQueryDto } from './earthquake.dto.js';
import { buildNotification, haversineKm, notificationLevel, parseMagmaTime } from './earthquake.geo.js';
import { LinksMetaPage, Wrapped } from '../common/geohazard.types.js';
import { Page1QueryDto, DateRangeSearchQueryDto } from '../common/geohazard.dto.js';
import { assertValidDateRange } from '../common/date-range.util.js';

@Injectable()
export class EarthquakeService {
  constructor(private readonly magma: MagmaHttpService) {}

  list(q: Page1QueryDto) {
    return this.magma.get<LinksMetaPage<EarthquakeStudy>>(EP.list, {
      query: { page: q.page ?? 1 },
      ttlMs: TTL.list,
    });
  }

  latest() {
    return this.magma.get<Wrapped<EarthquakeStudy>>(EP.latest, { ttlMs: TTL.latest });
  }

  byId(id: string) {
    return this.magma.get<Wrapped<EarthquakeStudy>>(EP.byId(id), { ttlMs: TTL.detail });
  }

  /** Tanggal dalam WIB, inklusif. `search` = wilayah/area terdampak. */
  filter(q: DateRangeSearchQueryDto) {
    assertValidDateRange(q.start_date, q.end_date);
    return this.magma.get<LinksMetaPage<EarthquakeStudy>>(EP.filter, {
      query: { start_date: q.start_date, end_date: q.end_date, search: q.search, page: q.page ?? 1 },
      ttlMs: TTL.filter,
    });
  }

  /**
   * Gempa terkini terdekat dari posisi pengguna. Data diambil dari `latest` +
   * halaman 1 `list` (keduanya ber-cache >= 3 dtk), tidak ada panggilan per-klien
   * ke MAGMA. Nilai magnitudo/lokasi/tsunami diteruskan apa adanya dari MAGMA.
   */
  async nearby(q: NearbyQueryDto): Promise<NearbyEarthquakeResponse> {
    const radiusKm = q.radius_km ?? 300;
    const maxAgeHours = q.max_age_hours ?? 6;
    const now = Date.now();

    const [latest, list] = await Promise.allSettled([this.latest(), this.list({ page: 1 })]);
    if (latest.status === 'rejected' && list.status === 'rejected') throw list.reason;

    const byId = new Map<string, EarthquakeStudy>();
    if (list.status === 'fulfilled') for (const e of list.value.data ?? []) byId.set(e.id, e);
    if (latest.status === 'fulfilled' && latest.value.data) byId.set(latest.value.data.id, latest.value.data);

    const events: NearbyEarthquake[] = [];
    for (const e of byId.values()) {
      if (!Number.isFinite(e.latitude) || !Number.isFinite(e.longitude)) continue;
      const eventMs = parseMagmaTime(e.local_datetime ?? e.date, e.time_zone);
      if (eventMs === null) continue; // waktu tak terbaca: jangan ditampilkan sebagai "terkini"
      const ageMin = Math.max(0, Math.round((now - eventMs) / 60_000));
      if (ageMin > maxAgeHours * 60) continue;

      const dist = haversineKm(q.lat, q.lng, e.latitude, e.longitude);
      if (dist > radiusKm) continue;

      const level = notificationLevel(e.magnitude, dist, e.berpotensi_tsunami);
      events.push({
        id: e.id,
        judul: e.judul,
        magnitude: e.magnitude,
        kedalaman: e.kedalaman,
        latitude: e.latitude,
        longitude: e.longitude,
        lokasi: e.lokasi,
        kota_terdekat: e.kota_terdekat,
        local_datetime: e.local_datetime,
        time_zone: e.time_zone,
        intensitas: e.intensitas,
        berpotensi_tsunami: e.berpotensi_tsunami,
        url: e.url,
        distance_km: Math.round(dist * 10) / 10,
        age_minutes: ageMin,
        notification: buildNotification(e, dist, level, eventMs),
      });
    }
    events.sort((a, b) => a.distance_km - b.distance_km);

    return {
      source: 'MAGMA Indonesia, PVMBG',
      disclaimer: 'Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.',
      generated_at: new Date(now).toISOString(),
      query: { lat: q.lat, lng: q.lng, radius_km: radiusKm, max_age_hours: maxAgeHours },
      has_alert: events.length > 0,
      nearest: events[0] ?? null,
      events,
    };
  }
}

import { NearbyCriteria } from '../common/geohazard.types.js';
import { haversineKm, parseMagmaTime, round1 } from '../common/geo.util.js';
import { quakeLevel, quakeNotification } from './earthquake.geo.js';
import { EarthquakeStudy, NearbyEarthquake } from './earthquake.types.js';

/** Saring (radius + umur) dan petakan gempa; urut dari yang terdekat. Fungsi murni. */
export function toNearbyEarthquakes(studies: EarthquakeStudy[], c: NearbyCriteria): NearbyEarthquake[] {
  const out: NearbyEarthquake[] = [];
  for (const e of studies) {
    if (!Number.isFinite(e.latitude) || !Number.isFinite(e.longitude)) continue;
    const eventMs = parseMagmaTime(e.local_datetime ?? e.date, e.time_zone);
    if (eventMs === null) continue; // waktu tak terbaca: jangan ditampilkan sebagai "terkini"
    const ageMin = Math.max(0, Math.round((c.now - eventMs) / 60_000));
    if (ageMin > c.quake.maxAgeHours * 60) continue;
    const dist = haversineKm(c.lat, c.lng, e.latitude, e.longitude);
    if (dist > c.quake.radiusKm) continue;

    out.push({
      id: e.id,
      dedupe_key: e.id,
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
      distance_km: round1(dist),
      age_minutes: ageMin,
      notification: quakeNotification(e, dist, quakeLevel(e.magnitude, dist, e.berpotensi_tsunami), eventMs),
    });
  }
  return out.sort((a, b) => a.distance_km - b.distance_km);
}

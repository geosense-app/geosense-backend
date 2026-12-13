import { NEARBY_FOOTER, NearbyCriteria, NearbyNotification, NotificationLevel } from '../common/geohazard.types.js';
import { formatWib, haversineKm, parseMagmaTime, round1 } from '../common/geo.util.js';
import { GroundMovementSummary, NearbyGroundMovement } from './ground-movement.types.js';

/** Prioritas notifikasi dari jarak saja (laporan MAGMA tidak punya skala numerik). */
export function groundMovementLevel(distanceKm: number): NotificationLevel {
  if (distanceKm <= 10) return 'tinggi';
  if (distanceKm <= 30) return 'sedang';
  return 'rendah';
}

function notification(g: GroundMovementSummary, dist: number, ms: number): NearbyNotification {
  const place = [g.kecamatan, g.kabupaten_kota, g.provinsi].filter(Boolean).join(', ');
  return {
    level: groundMovementLevel(dist),
    title: `Gerakan Tanah, ${Math.round(dist)} km dari Anda`,
    body: `${g.judul}${place ? ` (${place})` : ''}, ${formatWib(ms)}. ${NEARBY_FOOTER}`,
  };
}

/** Saring (radius + umur) dan petakan laporan gerakan tanah; urut dari yang terdekat. */
export function toNearbyGroundMovements(items: GroundMovementSummary[], c: NearbyCriteria): NearbyGroundMovement[] {
  const out: NearbyGroundMovement[] = [];
  for (const g of items) {
    if (!Number.isFinite(g.latitude) || !Number.isFinite(g.longitude)) continue;
    const ms = parseMagmaTime(g.iso_datetime, g.time_zone) ?? parseMagmaTime(g.local_datetime, g.time_zone);
    if (ms === null) continue;
    const ageMin = Math.max(0, Math.round((c.now - ms) / 60_000));
    if (ageMin > c.groundMovement.maxAgeHours * 60) continue;
    const dist = haversineKm(c.lat, c.lng, g.latitude, g.longitude);
    if (dist > c.groundMovement.radiusKm) continue;

    out.push({
      id: g.id,
      dedupe_key: g.id,
      judul: g.judul,
      pelapor: g.pelapor,
      latitude: g.latitude,
      longitude: g.longitude,
      provinsi: g.provinsi,
      kabupaten_kota: g.kabupaten_kota,
      kecamatan: g.kecamatan,
      kelurahan: g.kelurahan,
      local_datetime: g.local_datetime,
      time_zone: g.time_zone,
      iso_datetime: g.iso_datetime,
      deskripsi: g.deskripsi,
      kerentanan: g.kerentanan,
      rekomendasi: g.rekomendasi,
      url: g.url,
      distance_km: round1(dist),
      age_minutes: ageMin,
      notification: notification(g, dist, ms),
    });
  }
  return out.sort((a, b) => a.distance_km - b.distance_km);
}

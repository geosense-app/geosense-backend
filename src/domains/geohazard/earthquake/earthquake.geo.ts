import { EarthquakeStudy, NotificationLevel } from './earthquake.types.js';

const EARTH_RADIUS_KM = 6371.0088;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Jarak lingkaran-besar (km) antara dua titik lat/lng (rumus haversine). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

const ZONE_OFFSET: Record<string, string> = { WIB: '+07:00', WITA: '+08:00', WIT: '+09:00' };

/**
 * Parse `local_datetime` MAGMA ke epoch ms. Bila string tidak membawa offset
 * (mis. "2026-12-13 01:23:45"), dipakai offset dari `time_zone` (default WIB).
 * Mengembalikan null bila tidak bisa di-parse.
 */
export function parseMagmaTime(local: string | undefined, zone = 'WIB'): number | null {
  if (!local) return null;
  let s = local.trim().replace(' ', 'T');
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) s += ZONE_OFFSET[zone] ?? '+07:00';
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

/**
 * Prioritas NOTIFIKASI di aplikasi ini (bukan status resmi PVMBG):
 * ditentukan dari magnitudo, jarak ke pengguna, dan flag tsunami dari MAGMA.
 */
export function notificationLevel(
  magnitude: number,
  distanceKm: number,
  tsunami: boolean,
): NotificationLevel {
  if (tsunami || (magnitude >= 6 && distanceKm <= 300) || (magnitude >= 5 && distanceKm <= 100)) {
    return 'tinggi';
  }
  if ((magnitude >= 5 && distanceKm <= 300) || (magnitude >= 4 && distanceKm <= 100)) {
    return 'sedang';
  }
  return 'rendah';
}

const fmtTime = (ms: number) =>
  new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: 'short',
    hour12: false,
  }).format(new Date(ms)) + ' WIB';

export function buildNotification(
  q: Pick<EarthquakeStudy, 'magnitude' | 'kedalaman' | 'lokasi' | 'berpotensi_tsunami'>,
  distanceKm: number,
  level: NotificationLevel,
  eventMs: number | null,
) {
  const mag = Number(q.magnitude).toFixed(1);
  const dist = Math.round(distanceKm);
  const title = q.berpotensi_tsunami
    ? `Gempa Bumi M${mag} berpotensi tsunami, ${dist} km dari Anda`
    : `Gempa Bumi M${mag}, ${dist} km dari Anda`;
  const body =
    `${q.lokasi}. Kedalaman ${q.kedalaman} km` +
    (eventMs ? `, ${fmtTime(eventMs)}` : '') +
    `. Sumber: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi PVMBG.`;
  return { level, title, body };
}

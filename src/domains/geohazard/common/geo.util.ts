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
 * Parse waktu MAGMA ke epoch ms. Bila string tidak membawa offset
 * (mis. "2026-12-13 01:23:45"), dipakai offset dari `zone` (default WIB).
 * Mengembalikan null bila tidak bisa di-parse.
 */
export function parseMagmaTime(local: string | undefined | null, zone = 'WIB'): number | null {
  if (!local) return null;
  let s = local.trim().replace(' ', 'T');
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) s += ZONE_OFFSET[zone] ?? '+07:00';
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

export function formatWib(ms: number): string {
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
      hour12: false,
    }).format(new Date(ms)) + ' WIB'
  );
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

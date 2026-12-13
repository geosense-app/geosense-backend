import { NearbyNotification, NotificationLevel } from '../common/geohazard.types.js';
import { NEARBY_FOOTER } from '../common/geohazard.types.js';
import { formatWib } from '../common/geo.util.js';
import { EarthquakeStudy } from './earthquake.types.js';

/**
 * Prioritas NOTIFIKASI di aplikasi ini (bukan status resmi PVMBG):
 * dari magnitudo, jarak ke pengguna, dan flag tsunami dari MAGMA.
 */
export function quakeLevel(magnitude: number, distanceKm: number, tsunami: boolean): NotificationLevel {
  if (tsunami || (magnitude >= 6 && distanceKm <= 300) || (magnitude >= 5 && distanceKm <= 100)) {
    return 'tinggi';
  }
  if ((magnitude >= 5 && distanceKm <= 300) || (magnitude >= 4 && distanceKm <= 100)) {
    return 'sedang';
  }
  return 'rendah';
}

export function quakeNotification(
  q: Pick<EarthquakeStudy, 'magnitude' | 'kedalaman' | 'lokasi' | 'berpotensi_tsunami'>,
  distanceKm: number,
  level: NotificationLevel,
  eventMs: number | null,
): NearbyNotification {
  const mag = Number(q.magnitude).toFixed(1);
  const dist = Math.round(distanceKm);
  const title = q.berpotensi_tsunami
    ? `Gempa Bumi M${mag} berpotensi tsunami, ${dist} km dari Anda`
    : `Gempa Bumi M${mag}, ${dist} km dari Anda`;
  const body =
    `${q.lokasi}. Kedalaman ${q.kedalaman} km` +
    (eventMs ? `, ${formatWib(eventMs)}` : '') +
    `. ${NEARBY_FOOTER}`;
  return { level, title, body };
}

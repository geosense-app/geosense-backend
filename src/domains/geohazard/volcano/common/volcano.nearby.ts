import { NEARBY_FOOTER, NearbyCriteria, NotificationLevel } from '../../common/geohazard.types.js';
import { haversineKm, round1 } from '../../common/geo.util.js';
import { NearbyVolcano, VarReport } from '../volcano.types.js';

/** Label mengikuti format MAGMA ("Level III (Siaga)"). Hanya pemetaan nomor -> nama resmi. */
export const VOLCANO_STATUS_LABEL = {
  1: 'Level I (Normal)',
  2: 'Level II (Waspada)',
  3: 'Level III (Siaga)',
  4: 'Level IV (Awas)',
} as const;

export function volcanoLevel(status: number): NotificationLevel {
  return status >= 3 ? 'tinggi' : status === 2 ? 'sedang' : 'rendah';
}

/**
 * Gunung api dalam radius dengan status >= minStatus. Status TIDAK dihitung
 * ulang atau ditafsirkan: nilai `gunung_api.status` dari MAGMA dipakai apa adanya.
 */
export function toNearbyVolcanoes(reports: VarReport[], c: NearbyCriteria): NearbyVolcano[] {
  const out: NearbyVolcano[] = [];
  for (const r of reports) {
    const g = r?.gunung_api;
    const lat = g?.koordinat?.latitude;
    const lng = g?.koordinat?.longitude;
    if (!g || ![1, 2, 3, 4].includes(g.status) || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (g.status < c.volcano.minStatus) continue;
    const dist = haversineKm(c.lat, c.lng, lat, lng);
    if (dist > c.volcano.radiusKm) continue;

    const label = VOLCANO_STATUS_LABEL[g.status];
    out.push({
      id: g.code,
      dedupe_key: `${g.code}:${g.status}`,
      nama: g.nama,
      status: g.status,
      status_label: label,
      latitude: lat,
      longitude: lng,
      elevation: g.elevation,
      tanggal_laporan: r.laporan_terakhir?.tanggal ?? '',
      noticenumber: r.laporan_terakhir?.noticenumber ?? '',
      rekomendasi: r.laporan_terakhir?.rekomendasi ?? '',
      url: r.url,
      distance_km: round1(dist),
      notification: {
        level: volcanoLevel(g.status),
        title: `Gunung ${g.nama} berstatus ${label}, ${Math.round(dist)} km dari Anda`,
        body:
          `Status resmi MAGMA: ${label}` +
          (r.laporan_terakhir?.tanggal ? `. Laporan terakhir: ${r.laporan_terakhir.tanggal}` : '') +
          `. ${NEARBY_FOOTER}`,
      },
    });
  }
  // Status tertinggi dulu, lalu terdekat.
  return out.sort((a, b) => b.status - a.status || a.distance_km - b.distance_km);
}

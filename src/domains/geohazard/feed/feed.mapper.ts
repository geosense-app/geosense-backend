import { NEARBY_SOURCE } from '../common/geohazard.types.js';
import { parseMagmaTime } from '../common/geo.util.js';
import { EarthquakeStudy } from '../earthquake/earthquake.types.js';
import { GroundMovementSummary } from '../ground-movement/ground-movement.types.js';
import { VenEvent, VarReport } from '../volcano/volcano.types.js';
import { VOLCANO_STATUS_LABEL } from '../volcano/common/volcano.nearby.js';
import { FeedItem } from './feed.types.js';

const SOURCE_TAIL = `Sumber: ${NEARBY_SOURCE}.`;

/** Item feed + epoch ms untuk pengurutan (tidak dikirim ke klien). */
export interface Sortable {
  item: FeedItem;
  ms: number;
}

export function stripHtml(s: string | null | undefined, max = 220): string {
  if (!s) return '';
  const t = s
    .replace(/<\s*(br|\/p|\/li|\/div)\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** "2026-12-13 09:14:05" / ISO -> "09:14 WIB". */
function clock(local: string | null | undefined, zone: string | null | undefined): string {
  const m = /(\d{2}):(\d{2})/.exec(local ?? '');
  return m ? `${m[1]}:${m[2]} ${zone || 'WIB'}` : '';
}

const msOf = (local?: string | null, zone?: string | null) => parseMagmaTime(local, zone || 'WIB');

const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());

const gunungName = (n: string) => (/^(gunung|g\.)\s/i.test(n.trim()) ? n.trim() : `G. ${n.trim()}`);

export function quakeToFeed(e: EarthquakeStudy): Sortable {
  const local = e.local_datetime ?? e.date;
  const ms = msOf(local, e.time_zone ?? e.zone);
  const mag = Number(e.magnitude).toFixed(1);
  const intensitas = e.intensitas?.trim();
  const tsunami = e.berpotensi_tsunami === true;
  return {
    ms: ms ?? 0,
    item: {
      id: `gempa:${e.id}`,
      category: 'gempa',
      badge: tsunami ? 'POTENSI TSUNAMI' : intensitas ? `${intensitas} MMI` : `M ${mag}`,
      time: clock(local, e.time_zone ?? e.zone),
      occurred_at: iso(ms),
      title: e.judul?.trim() || `Gempa Bumi M ${mag} — ${e.lokasi}`,
      description:
        `M ${mag}, kedalaman ${e.kedalaman} km. ${e.lokasi}. ` +
        `${tsunami ? 'Berpotensi tsunami.' : 'Tidak berpotensi tsunami.'} ${SOURCE_TAIL}`,
      latitude: Number.isFinite(e.latitude) ? e.latitude : null,
      longitude: Number.isFinite(e.longitude) ? e.longitude : null,
      url: e.url ?? null,
    },
  };
}

export function groundMovementToFeed(g: GroundMovementSummary): Sortable {
  const ms = msOf(g.local_datetime, g.time_zone);
  const area = [g.kecamatan, g.kabupaten_kota, g.provinsi].filter(Boolean).join(', ');
  const body = stripHtml(g.deskripsi);
  return {
    ms: ms ?? 0,
    item: {
      id: `longsor:${g.id}`,
      category: 'longsor',
      badge: g.kerentanan?.trim() ? g.kerentanan.trim().toUpperCase() : 'GERAKAN TANAH',
      time: clock(g.local_datetime, g.time_zone),
      occurred_at: iso(ms),
      title: g.judul?.trim() || `Gerakan Tanah — ${area}`,
      description: `${area ? `${area}. ` : ''}${body ? `${body} ` : ''}${SOURCE_TAIL}`,
      latitude: Number.isFinite(g.latitude) ? g.latitude : null,
      longitude: Number.isFinite(g.longitude) ? g.longitude : null,
      url: g.url ?? null,
    },
  };
}

/** VEN = notifikasi erupsi. */
export function venToFeed(v: VenEvent): Sortable {
  const ms = msOf(v.local_datetime, v.time_zone);
  const desc = stripHtml(v.deskripsi?.visual) || stripHtml(v.deskripsi?.instrumental);
  return {
    ms: ms ?? 0,
    item: {
      id: `gunung:ven:${v.id}`,
      category: 'gunung',
      badge: v.tingkat_aktivitas?.trim() || 'ERUPSI',
      time: clock(v.local_datetime, v.time_zone),
      occurred_at: iso(ms),
      title: `${gunungName(v.nama_gunung_api)} — Notifikasi Erupsi`,
      description: `${desc ? `${desc} ` : ''}${SOURCE_TAIL}`,
      latitude: Number.isFinite(v.latitude) ? v.latitude : null,
      longitude: Number.isFinite(v.longitude) ? v.longitude : null,
      url: v.share?.url ?? null,
    },
  };
}

/** VAR = status resmi gunung api saat ini (hanya relevan untuk hari ini). */
export function varToFeed(r: VarReport): Sortable {
  const g = r.gunung_api;
  const tanggal = r.laporan_terakhir?.tanggal;
  const ms = msOf(tanggal, 'WIB');
  return {
    ms: ms ?? 0,
    item: {
      id: `gunung:var:${g.code}:${r.laporan_terakhir?.noticenumber ?? g.status}`,
      category: 'gunung',
      badge: VOLCANO_STATUS_LABEL[g.status],
      time: clock(tanggal, 'WIB'),
      occurred_at: iso(ms),
      title: `${gunungName(g.nama)} — ${VOLCANO_STATUS_LABEL[g.status]}`,
      description: `${stripHtml(r.laporan_terakhir?.rekomendasi)} ${SOURCE_TAIL}`.trim(),
      latitude: g.koordinat?.latitude ?? null,
      longitude: g.koordinat?.longitude ?? null,
      url: r.url ?? null,
    },
  };
}

/** Tanggal (YYYY-MM-DD) dari epoch ms, dalam WIB. */
export const wibDate = (ms: number) => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);

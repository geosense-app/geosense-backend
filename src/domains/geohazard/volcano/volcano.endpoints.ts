const BASE = '/api/v2/volcano';
const e = encodeURIComponent;

/** Path upstream MAGMA (sesuai Postman collection "Gunung Api"). */
export const VOLCANO_ENDPOINTS = {
  var: {
    list: `${BASE}/var`,
    filter: `${BASE}/var/filter`,
    byCode: (code: string) => `${BASE}/var/${e(code)}`,
    byNotice: (code: string, notice: string) => `${BASE}/var/${e(code)}/${e(notice)}`,
  },
  ven: {
    list: `${BASE}/ven`,
    latest: `${BASE}/ven/latest`,
    filter: `${BASE}/ven/filter`,
    byId: (id: string) => `${BASE}/ven/${e(id)}`,
  },
  vona: {
    list: `${BASE}/vona`,
    latest: `${BASE}/vona/latest`,
    filter: `${BASE}/vona/filter`,
    byUuid: (uuid: string) => `${BASE}/vona/${e(uuid)}`,
  },
  visual: {
    list: `${BASE}/visual`,
    detail: (id: string) => `${BASE}/visual/${e(id)}/detail`,
  },
  helicorder: {
    list: `${BASE}/helicorder`,
    detail: (scnl: string) => `${BASE}/helicorder/${e(scnl)}/detail`,
  },
} as const;

/**
 * TTL cache server-side (ms). Semua >= 3000 (batas anti-polling).
 * Disesuaikan dengan sifat data di dokumentasi MAGMA.
 */
export const VOLCANO_TTL = {
  var: 5 * 60_000, // laporan 24 jam / 6 jam
  varDetail: 60 * 60_000, // laporan per noticenumber tidak berubah
  event: 30_000, // VEN & VONA terbaru
  eventDetail: 10 * 60_000,
  filter: 60_000,
  visual: 30_000, // frame terbaru kamera
  helicorder: 60_000, // gambar diperbarui tiap beberapa menit
} as const;

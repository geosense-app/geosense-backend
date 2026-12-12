const BASE = '/api/public/cap';
const e = encodeURIComponent;

/** Path upstream MAGMA (sesuai Postman collection "Common Alerting Protocol (CAP)"). */
export const CAP_ENDPOINTS = {
  feed: `${BASE}/feed`,
  vona: {
    byNotice: (noticeNumber: string) => `${BASE}/vona/${e(noticeNumber)}`,
    /** Param = Smithsonian ID (bukan kode gunung PVMBG). */
    latest: (smithsonianId: string) => `${BASE}/vona/latest/${e(smithsonianId)}`,
  },
  ven: {
    byUuid: (uuid: string) => `${BASE}/ven/${e(uuid)}`,
  },
} as const;

/**
 * TTL cache server-side (ms), mengikuti Cache-Control upstream.
 */
export const CAP_TTL = {
  feed: 30_000, // feed berubah saat notice baru terbit
  latest: 30_000, // "latest" per gunung
  detail: 6 * 60 * 60_000, // VONA/VEN per notice immutable (6 jam)
} as const;

const BASE = '/api/v2/ground-movement';

export const GROUND_MOVEMENT_ENDPOINTS = {
  list: BASE,
  latest: `${BASE}/latest`,
  filter: `${BASE}/filter`,
  byId: (id: string) => `${BASE}/${encodeURIComponent(id)}`,
} as const;

/**
 * Catatan: byId & latest menambah view count laporan di MAGMA pada setiap
 * panggilan. TTL cache yang cukup panjang mencegah hit palsu berulang.
 */
export const GROUND_MOVEMENT_TTL = {
  list: 60_000,
  latest: 60_000,
  detail: 10 * 60_000,
  filter: 60_000,
} as const;

const BASE = '/api/v2/earthquake-tsunami';

export const EARTHQUAKE_ENDPOINTS = {
  list: BASE,
  latest: `${BASE}/latest`,
  filter: `${BASE}/filter`,
  byId: (id: string) => `${BASE}/${encodeURIComponent(id)}`,
} as const;

export const EARTHQUAKE_TTL = {
  list: 60_000,
  latest: 30_000,
  detail: 10 * 60_000,
  filter: 60_000,
} as const;

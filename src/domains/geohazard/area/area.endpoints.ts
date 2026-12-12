const BASE = '/api/v2/area';

export const AREA_ENDPOINTS = {
  provinces: `${BASE}/provinces`,
  cities: (provinceId: string) => `${BASE}/provinces/${encodeURIComponent(provinceId)}/cities`,
  districts: (cityId: string) => `${BASE}/cities/${encodeURIComponent(cityId)}/districts`,
} as const;

/** Data wilayah administratif nyaris statis. */
export const AREA_TTL = 24 * 60 * 60_000;

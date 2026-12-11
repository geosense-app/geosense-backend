const BASE = '/api/public/geohazard';

/** Path upstream MAGMA (sesuai Postman collection "Geospatial API"). */
export const GEOSPATIAL_ENDPOINTS = {
  myLocation: `${BASE}/my-location`,
  wms: `${BASE}/map-layer/wms`,
  layers: `${BASE}/map-layer/layers`,
} as const;

/** TTL cache server-side (ms). */
export const GEOSPATIAL_TTL = {
  myLocation: 60_000, // lookup poligon statis; koordinat sama -> hasil sama
  layers: 60 * 60_000, // daftar workspace jarang berubah
} as const;

/** Rentang koordinat yang diterima upstream (wilayah Indonesia). */
export const GEO_RANGE = {
  lat: { min: -11.5, max: 6.5 },
  lng: { min: 94.5, max: 141.5 },
} as const;

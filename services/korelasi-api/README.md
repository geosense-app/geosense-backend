# GeoSense Korelasi API

NestJS API for the Flutter application.

## Install and run

```sh
npm install
npm run start:dev
```

Copy `.env.example` to `.env` before running if you need to change local
settings. On PowerShell, use `Copy-Item .env.example .env`. The server listens
on `0.0.0.0` and defaults to port `3000`.

Endpoints:

- `GET /api/v1/korelasi?lat=&lon=` — latest earthquake data from MAGMA and
  optional current precipitation from Open-Meteo. Coordinates are optional but
  must be supplied together; `lat` must be between -90 and 90, and `lon`
  between -180 and 180. Without coordinates or if Open-Meteo is unavailable,
  precipitation `nilai` is `null` with a `keterangan`.
- `GET /api/v1/panduan/titik-kumpul?lat=&lng=&radius=` — OpenStreetMap
  assembly points tagged `emergency=assembly_point`; radius is limited to
  1–5000 metres.
- `GET /health` — `{ "status": "ok" }`.

All endpoints are limited to 30 requests per minute per client IP. HTTP errors
use `{ "error": { "code": "...", "message": "..." } }`; unexpected internal
details are not returned.

The assembly-points endpoint queries Overpass with a 10-second timeout,
validates geographic coordinates, and caches responses using
`CACHE_TTL_SECONDS`. Responses include `© OpenStreetMap contributors` and the
ODbL license. No synthetic points are returned when OpenStreetMap has no
matching records.

## Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | Listening port; defaults to `3000`. |
| `NODE_ENV` | Set to `development` for local development. |
| `CACHE_TTL_SECONDS` | GET response-cache lifetime in seconds; defaults to `120`. |
| `CORS_ORIGIN` | Allowed origin, or comma-separated origins. If omitted, `*` is used only in development; it must be configured for other environments. |
| `MAGMA_BASE_URL` | MAGMA API base URL; defaults to `https://vsi.esdm.go.id/data/api`. |
| `MAGMA_TOKEN` | Bearer token provided by the server environment; never commit or log it. |
| `RAIN_CACHE_TTL_SECONDS` | Open-Meteo cache lifetime per coordinate rounded to two decimals; defaults to `600`. |

The korelasi endpoint calls
`{MAGMA_BASE_URL}/v2/earthquake-tsunami/latest` using the `MAGMA_TOKEN` bearer
token. It caches the last successful mapped response for `CACHE_TTL_SECONDS`
and never sends upstream requests more frequently than once every three
seconds. If MAGMA is unavailable, the last response is returned with
`metadata.stale: true` and its original `metadata.fetched_at`; when no response
has been cached, the API returns a structured service-unavailable error.

Precipitation is requested from Open-Meteo with `current=precipitation` and
`timezone=auto`. Values and units are passed through from the upstream response;
no intensity categories are inferred. Weather failures return a null value and
do not discard the earthquake response. Request failures are not logged with
user coordinates.

## Validation commands

```sh
npm run build
npm test
npm audit
```

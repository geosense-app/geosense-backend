import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, timeout } from 'rxjs';
import { MagmaHttpService } from '../../magma/http/magma-http.service.js';
import { EARTHQUAKE_ENDPOINTS } from '../geohazard/earthquake/earthquake.endpoints.js';
import { KorelasiQueryDto } from './dto/korelasi-query.dto.js';
import {
  MagmaEarthquakeLatestPayload,
  mapMagmaEarthquakeLatest,
  MappedEarthquakeResponse,
} from './magma-earthquake.mapper.js';

interface OpenMeteoResponse {
  current?: {
    precipitation?: number;
    time?: string;
    interval?: number | null;
  };
  current_units?: {
    precipitation?: string;
  };
}

interface CurahHujanMeasurement {
  nilai: number;
  unit: string;
  waktu: string;
  interval_detik: number | null;
}

export interface CurahHujanResponse {
  nilai: number | null;
  unit: string | null;
  waktu: string | null;
  interval_detik: number | null;
  sumber: 'Open-Meteo';
  sumber_url: string;
  latitude: number | null;
  longitude: number | null;
  keterangan?: string;
}

export type KorelasiResponse = MappedEarthquakeResponse & {
  curah_hujan: CurahHujanResponse;
};

@Injectable()
export class KorelasiService {
  private static readonly OPEN_METEO_URL =
    'https://api.open-meteo.com/v1/forecast';
  private static readonly OPEN_METEO_SOURCE_URL = 'https://open-meteo.com/';
  private static readonly RAIN_REQUEST_TIMEOUT_MS = 5_000;

  private readonly rainCacheTtlMs: number;
  private cached?: {
    response: MappedEarthquakeResponse;
    cachedAt: number;
  };
  private readonly rainCache = new Map<
    string,
    { measurement: CurahHujanMeasurement; cachedAt: number }
  >();
  private readonly rainRequestsInFlight = new Map<
    string,
    Promise<CurahHujanMeasurement | null>
  >();
  private requestInFlight?: Promise<MappedEarthquakeResponse>;

  constructor(
    private readonly magma: MagmaHttpService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    const ttlSeconds = Number(
      this.configService.get<string>('RAIN_CACHE_TTL_SECONDS', '600'),
    );
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('RAIN_CACHE_TTL_SECONDS must be a positive integer.');
    }
    this.rainCacheTtlMs = ttlSeconds * 1_000;
  }

  async getKorelasi(
    query: KorelasiQueryDto = new KorelasiQueryDto(),
  ): Promise<KorelasiResponse> {
    const [earthquake, rainfall] = await Promise.all([
      this.getEarthquakeData(),
      this.getRainfall(query),
    ]);
    return { ...earthquake, curah_hujan: rainfall };
  }

  private async getEarthquakeData(): Promise<MappedEarthquakeResponse> {
    const ttlSeconds = Number(
      this.configService.get<string>('CACHE_TTL_SECONDS', '120'),
    );
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('CACHE_TTL_SECONDS must be a positive integer.');
    }
    const ttlMs = ttlSeconds * 1_000;

    if (this.cached && Date.now() - this.cached.cachedAt < ttlMs) {
      return this.withStale(this.cached.response, false);
    }

    const request = this.requestInFlight ?? this.fetchAndCache(ttlMs);
    this.requestInFlight = request;
    try {
      return await request;
    } catch {
      if (this.cached) {
        return this.withStale(this.cached.response, true);
      }
      throw new ServiceUnavailableException(
        'Data gempa MAGMA sementara tidak tersedia.',
      );
    } finally {
      if (this.requestInFlight === request) {
        this.requestInFlight = undefined;
      }
    }
  }

  private async fetchAndCache(
    ttlMs: number,
  ): Promise<MappedEarthquakeResponse> {
    const payload = await this.magma.get<MagmaEarthquakeLatestPayload>(
      EARTHQUAKE_ENDPOINTS.latest,
      { ttlMs },
    );
    if (payload?.success !== true || !payload.data) {
      throw new Error('MAGMA returned an unsuccessful response.');
    }
    const response = mapMagmaEarthquakeLatest(
      payload,
      new Date().toISOString(),
    );
    this.cached = { response, cachedAt: Date.now() };
    return response;
  }

  private async getRainfall(
    query: KorelasiQueryDto,
  ): Promise<CurahHujanResponse> {
    const { lat, lon } = query;
    if (lat === undefined || lon === undefined) {
      return this.unavailableRainfall(
        null,
        null,
        'lokasi tidak tersedia',
      );
    }

    const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
    const cached = this.rainCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < this.rainCacheTtlMs) {
      return this.rainfallResponse(cached.measurement, lat, lon);
    }
    if (cached) this.rainCache.delete(cacheKey);

    let request = this.rainRequestsInFlight.get(cacheKey);
    if (!request) {
      request = this.fetchRainfall(lat, lon);
      this.rainRequestsInFlight.set(cacheKey, request);
    }

    try {
      const measurement = await request;
      if (!measurement) {
        return this.unavailableRainfall(
          lat,
          lon,
          'data curah hujan tidak tersedia',
        );
      }
      this.rainCache.set(cacheKey, { measurement, cachedAt: Date.now() });
      return this.rainfallResponse(measurement, lat, lon);
    } finally {
      if (this.rainRequestsInFlight.get(cacheKey) === request) {
        this.rainRequestsInFlight.delete(cacheKey);
      }
    }
  }

  private async fetchRainfall(
    latitude: number,
    longitude: number,
  ): Promise<CurahHujanMeasurement | null> {
    try {
      const response = await firstValueFrom(
        this.httpService
          .get<OpenMeteoResponse>(KorelasiService.OPEN_METEO_URL, {
            params: {
              latitude,
              longitude,
              current: 'precipitation',
              timezone: 'auto',
            },
          })
          .pipe(timeout(KorelasiService.RAIN_REQUEST_TIMEOUT_MS)),
      );
      const measurement = response.data;
      const precipitation = measurement?.current?.precipitation;
      const unit = measurement?.current_units?.precipitation;
      const time = measurement?.current?.time;
      const interval = measurement?.current?.interval;
      if (
        typeof precipitation !== 'number' ||
        !Number.isFinite(precipitation) ||
        typeof unit !== 'string' ||
        typeof time !== 'string'
      ) {
        return null;
      }
      return {
        nilai: precipitation,
        unit,
        waktu: time,
        interval_detik: interval ?? null,
      };
    } catch {
      return null;
    }
  }

  private rainfallResponse(
    measurement: CurahHujanMeasurement,
    latitude: number,
    longitude: number,
  ): CurahHujanResponse {
    return {
      ...measurement,
      sumber: 'Open-Meteo',
      sumber_url: KorelasiService.OPEN_METEO_SOURCE_URL,
      latitude,
      longitude,
    };
  }

  private unavailableRainfall(
    latitude: number | null,
    longitude: number | null,
    keterangan: string,
  ): CurahHujanResponse {
    return {
      nilai: null,
      unit: null,
      waktu: null,
      interval_detik: null,
      sumber: 'Open-Meteo',
      sumber_url: KorelasiService.OPEN_METEO_SOURCE_URL,
      latitude,
      longitude,
      keterangan,
    };
  }

  private withStale(
    response: MappedEarthquakeResponse,
    stale: boolean,
  ): MappedEarthquakeResponse {
    return {
      ...response,
      metadata: { ...response.metadata, stale },
    };
  }
}

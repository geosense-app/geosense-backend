// Queries Overpass for validated assembly-point data and caches results.
import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, timeout } from 'rxjs';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto.js';

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: { name?: string };
}

export interface TitikKumpul {
  id: string;
  nama: string | null;
  lat: number;
  lng: number;
}

export interface TitikKumpulResponse {
  data: TitikKumpul[];
  attribution: string;
  license: 'ODbL';
}

@Injectable()
export class PanduanService {
  private static readonly OVERPASS_URL =
    'https://overpass-api.de/api/interpreter';
  private static readonly REQUEST_TIMEOUT_MS = 10_000;

  private readonly cacheTtlMs: number;
  private readonly cache = new Map<
    string,
    { response: TitikKumpulResponse; cachedAt: number }
  >();
  private readonly requestsInFlight = new Map<
    string,
    Promise<TitikKumpulResponse>
  >();

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    const ttlSeconds = Number(
      this.configService.get<string>('CACHE_TTL_SECONDS', '120'),
    );
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('CACHE_TTL_SECONDS must be a positive integer.');
    }
    this.cacheTtlMs = ttlSeconds * 1_000;
  }

  async getTitikKumpul(
    query: TitikKumpulQueryDto,
  ): Promise<TitikKumpulResponse> {
    const cacheKey = `assembly-points:${query.lat}:${query.lng}:${query.radius}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < this.cacheTtlMs) {
      return cached.response;
    }
    if (cached) this.cache.delete(cacheKey);

    let request = this.requestsInFlight.get(cacheKey);
    if (!request) {
      request = this.fetchTitikKumpul(query);
      this.requestsInFlight.set(cacheKey, request);
    }

    try {
      const response = await request;
      this.cache.set(cacheKey, { response, cachedAt: Date.now() });
      return response;
    } finally {
      if (this.requestsInFlight.get(cacheKey) === request) {
        this.requestsInFlight.delete(cacheKey);
      }
    }
  }

  private async fetchTitikKumpul(
    query: TitikKumpulQueryDto,
  ): Promise<TitikKumpulResponse> {
    const overpassQuery = [
      '[out:json][timeout:10];(',
      `node["emergency"="assembly_point"](around:${query.radius},${query.lat},${query.lng});`,
      `way["emergency"="assembly_point"](around:${query.radius},${query.lat},${query.lng});`,
      `relation["emergency"="assembly_point"](around:${query.radius},${query.lat},${query.lng});`,
      ');out center tags;',
    ].join('');

    try {
      const response = await firstValueFrom(
        this.httpService
          .post<{ elements: OverpassElement[] }>(
            PanduanService.OVERPASS_URL,
            new URLSearchParams({ data: overpassQuery }).toString(),
            {
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
              },
            },
          )
          .pipe(timeout(PanduanService.REQUEST_TIMEOUT_MS)),
      );
      if (!Array.isArray(response.data?.elements)) {
        throw new Error('Invalid Overpass response');
      }

      const points = response.data.elements.flatMap((element) => {
        const latitude = element.lat ?? element.center?.lat;
        const longitude = element.lon ?? element.center?.lon;
        if (
          typeof latitude !== 'number' ||
          typeof longitude !== 'number' ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          return [];
        }
        return [
          {
            id: `${element.type}/${element.id}`,
            nama: element.tags?.name ?? null,
            lat: latitude,
            lng: longitude,
          },
        ];
      });

      return {
        data: points,
        attribution: '© OpenStreetMap contributors',
        license: 'ODbL',
      };
    } catch {
      throw new ServiceUnavailableException(
        'Data titik kumpul sementara tidak tersedia.',
      );
    }
  }
}

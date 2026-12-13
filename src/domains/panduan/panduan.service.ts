import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import { firstValueFrom, timeout } from 'rxjs';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto.js';
import type { PanduanGuide, PanduanJenis } from './dto/panduan-guide.dto.js';
import {
  getPanduanGuide,
  getPanduanGuideByJenis,
} from './panduan-guide.data.js';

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

@Injectable()
export class PanduanService {
  private static readonly OVERPASS_URL =
    'https://ovp.dresel.systems/api-as/interpreter';
  private static readonly REQUEST_TIMEOUT_MS = 10_000;

  constructor(
    private readonly httpService: HttpService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly configService: ConfigService,
  ) {}

  async getTitikKumpul(query: TitikKumpulQueryDto) {
    const cacheKey = `assembly-points:${query.lat}:${query.lng}:${query.radius}`;
    const cached = await this.cache.get<TitikKumpul[]>(cacheKey);
    if (cached) {
      return {
        data: cached,
        attribution: '© OpenStreetMap contributors',
        license: 'ODbL',
      };
    }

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
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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

      const ttlSeconds = Number(
        this.configService.get<string>('CACHE_TTL_SECONDS', '120'),
      );
      await this.cache.set(cacheKey, points, ttlSeconds * 1_000);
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

  getPanduanGuide(jenis?: PanduanJenis): PanduanGuide[] {
    return getPanduanGuide(jenis);
  }

  getPanduanGuideByJenis(jenis: PanduanJenis): PanduanGuide | undefined {
    return getPanduanGuideByJenis(jenis);
  }
}

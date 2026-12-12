import { HttpService } from '@nestjs/axios';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { of, throwError } from 'rxjs';
import { vi, type Mock } from 'vitest';
import { MagmaHttpService } from '../../magma/http/magma-http.service.js';
import {
  EARTHQUAKE_ENDPOINTS,
  EARTHQUAKE_TTL,
} from '../geohazard/earthquake/earthquake.endpoints.js';
import type { MagmaEarthquakeLatestPayload } from './magma-earthquake.mapper.js';
import { KorelasiService } from './korelasi.service.js';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const magmaPayload = JSON.parse(
  readFileSync(
    new URL('./fixtures/earthquake-latest.json', import.meta.url),
    'utf8',
  ),
) as MagmaEarthquakeLatestPayload;

function upstreamResponse(data: unknown) {
  return of({ data }) as never;
}

describe('KorelasiService', () => {
  let service: KorelasiService;
  let module: TestingModule;
  let httpGet: Mock;
  let magmaGet: Mock;
  let configGet: Mock;
  let config: Record<string, string>;

  beforeEach(async () => {
    config = { RAIN_CACHE_TTL_SECONDS: '600' };
    httpGet = vi.fn();
    magmaGet = vi.fn().mockResolvedValue(magmaPayload);
    configGet = vi.fn(
      (key: string, defaultValue?: string) => config[key] ?? defaultValue,
    );
    module = await Test.createTestingModule({
      providers: [
        KorelasiService,
        { provide: HttpService, useValue: { get: httpGet } },
        { provide: MagmaHttpService, useValue: { get: magmaGet } },
        { provide: ConfigService, useValue: { get: configGet } },
      ],
    }).compile();
    service = module.get<KorelasiService>(KorelasiService);
  });

  afterEach(async () => {
    await module.close();
    vi.useRealTimers();
  });

  it('uses the existing MAGMA client and explains rainfall when location is omitted', async () => {
    const response = await service.getKorelasi();

    expect(magmaGet).toHaveBeenCalledWith(EARTHQUAKE_ENDPOINTS.latest, {
      ttlMs: EARTHQUAKE_TTL.latest,
    });
    expect(response.data.id).toBe(magmaPayload.data.id);
    expect(response.curah_hujan).toMatchObject({
      nilai: null,
      interval_detik: null,
      keterangan: 'lokasi tidak tersedia',
      sumber: 'Open-Meteo',
      latitude: null,
      longitude: null,
    });
    expect(Object.keys(response)).toEqual([
      'data',
      'metadata',
      'curah_hujan',
    ]);
    expect(Object.keys(response.curah_hujan)).toEqual([
      'nilai',
      'unit',
      'waktu',
      'interval_detik',
      'sumber',
      'sumber_url',
      'latitude',
      'longitude',
      'keterangan',
    ]);
    expect(httpGet).not.toHaveBeenCalled();
  });

  it('requests current precipitation with coordinates and source units', async () => {
    httpGet.mockReturnValue(
      upstreamResponse({
        current: {
          precipitation: 0.6,
          time: '2026-12-12T10:00',
          interval: 900,
        },
        current_units: { precipitation: 'mm' },
      }),
    );

    const response = await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(httpGet).toHaveBeenCalledWith(OPEN_METEO_URL, {
      params: {
        latitude: -6.2,
        longitude: 106.8,
        current: 'precipitation',
        timezone: 'auto',
      },
    });
    expect(response.curah_hujan).toEqual({
      nilai: 0.6,
      unit: 'mm',
      waktu: '2026-12-12T10:00',
      interval_detik: 900,
      sumber: 'Open-Meteo',
      sumber_url: 'https://open-meteo.com/',
      latitude: -6.2,
      longitude: 106.8,
      keterangan: null,
    });
    expect(Object.keys(response)).toEqual([
      'data',
      'metadata',
      'curah_hujan',
    ]);
    expect(Object.keys(response.data)).toEqual([
      'id',
      'judul',
      'magnitude',
      'kedalaman',
      'local_datetime',
      'time_zone',
      'lokasi',
      'kota_terdekat',
      'latitude',
      'longitude',
      'berpotensi_tsunami',
      'intensitas',
      'deskripsi_teks',
      'rekomendasi_teks',
      'sumber_url',
    ]);
    expect(response.metadata).toMatchObject({
      sumber: 'MAGMA Indonesia, PVMBG',
      stale: false,
      disclaimer: 'Aplikasi ini bukan kanal peringatan resmi PVMBG',
    });
    expect(Number.isNaN(Date.parse(response.metadata.fetched_at))).toBe(false);
  });

  it('keeps earthquake data available when Open-Meteo fails', async () => {
    httpGet.mockReturnValue(throwError(() => new Error('upstream failure')));

    const response = await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(response.data.id).toBe(magmaPayload.data.id);
    expect(response.curah_hujan).toMatchObject({
      nilai: null,
      interval_detik: null,
      keterangan: 'data curah hujan tidak tersedia',
      latitude: -6.2,
      longitude: 106.8,
    });
  });

  it('caches rainfall by coordinates rounded to two decimals', async () => {
    httpGet.mockReturnValue(
      upstreamResponse({
        current: { precipitation: 0, time: '2026-12-12T10:00' },
        current_units: { precipitation: 'mm' },
      }),
    );

    await service.getKorelasi({ lat: -6.201, lon: 106.801 });
    const cached = await service.getKorelasi({ lat: -6.204, lon: 106.804 });

    expect(httpGet).toHaveBeenCalledTimes(1);
    expect(cached.curah_hujan).toMatchObject({
      nilai: 0,
      latitude: -6.204,
      longitude: 106.804,
    });
  });

  it('expires rainfall cache after RAIN_CACHE_TTL_SECONDS', async () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    httpGet.mockReturnValue(
      upstreamResponse({
        current: { precipitation: 0.4, time: '2026-12-12T10:00' },
        current_units: { precipitation: 'mm' },
      }),
    );

    await service.getKorelasi({ lat: -6.2, lon: 106.8 });
    vi.advanceTimersByTime(600_001);
    await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(httpGet).toHaveBeenCalledTimes(2);
  });

  it('returns the last cached MAGMA response as stale after an upstream failure', async () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    const fresh = await service.getKorelasi();
    vi.advanceTimersByTime(EARTHQUAKE_TTL.latest + 1);
    magmaGet.mockRejectedValueOnce(new Error('upstream error'));

    const stale = await service.getKorelasi();

    expect(stale.data).toEqual(fresh.data);
    expect(stale.metadata.fetched_at).toBe(fresh.metadata.fetched_at);
    expect(stale.metadata.stale).toBe(true);
  });

  it('returns a structured service error if MAGMA fails without cached data', async () => {
    magmaGet.mockRejectedValueOnce(new Error('upstream error'));

    try {
      await service.getKorelasi();
      throw new Error('Expected MAGMA failure to reject.');
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect((error as ServiceUnavailableException).getResponse()).toMatchObject(
        {
          statusCode: 503,
          message: 'Data gempa MAGMA sementara tidak tersedia.',
          code: 'MAGMA_DATA_UNAVAILABLE',
        },
      );
    }
  });
});

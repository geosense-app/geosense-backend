import { HttpService } from '@nestjs/axios';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { of, throwError } from 'rxjs';
import { MagmaHttpService } from '../../magma/http/magma-http.service.js';
import { EARTHQUAKE_ENDPOINTS } from '../geohazard/earthquake/earthquake.endpoints.js';
import { KorelasiService } from './korelasi.service.js';
import { MagmaEarthquakeLatestPayload } from './magma-earthquake.mapper.js';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const magmaPayload = JSON.parse(
  readFileSync(
    resolve(import.meta.dirname, '../../../test/fixtures/earthquake-latest.json'),
    'utf8',
  ),
) as MagmaEarthquakeLatestPayload;

function upstreamResponse(data: unknown) {
  return of({ data }) as never;
}

describe('KorelasiService', () => {
  let service: KorelasiService;
  let module: TestingModule;
  let magmaGet: ReturnType<typeof vi.fn>;
  let config: Record<string, string>;

  beforeEach(async () => {
    config = {
      CACHE_TTL_SECONDS: '120',
      RAIN_CACHE_TTL_SECONDS: '600',
    };
    magmaGet = vi.fn();
    module = await Test.createTestingModule({
      providers: [
        KorelasiService,
        {
          provide: MagmaHttpService,
          useValue: { get: magmaGet },
        },
        {
          provide: HttpService,
          useValue: { get: vi.fn() },
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn(
              (key: string, defaultValue?: string) => config[key] ?? defaultValue,
            ),
          },
        },
      ],
    }).compile();
    service = module.get<KorelasiService>(KorelasiService);
  });

  afterEach(async () => {
    await module.close();
    vi.useRealTimers();
  });

  it('fetches MAGMA data via MagmaHttpService and returns a no-location rainfall explanation', async () => {
    magmaGet.mockResolvedValue(magmaPayload);

    const response = await service.getKorelasi();

    expect(magmaGet).toHaveBeenCalledWith(EARTHQUAKE_ENDPOINTS.latest, {
      ttlMs: 120_000,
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
    expect(magmaGet).toHaveBeenCalledTimes(1);
  });

  it('requests current precipitation with axios params and source units', async () => {
    magmaGet.mockResolvedValue(magmaPayload);
    const http = module.get<HttpService>(HttpService);
    const httpSpy = vi.spyOn(http, 'get').mockReturnValue(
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

    expect(httpSpy).toHaveBeenCalledWith(OPEN_METEO_URL, {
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
    });
  });

  it('keeps earthquake data available when Open-Meteo fails', async () => {
    magmaGet.mockResolvedValue(magmaPayload);
    const http = module.get<HttpService>(HttpService);
    vi.spyOn(http, 'get').mockReturnValue(
      throwError(() => new Error('upstream failure')),
    );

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
    magmaGet.mockResolvedValue(magmaPayload);
    const http = module.get<HttpService>(HttpService);
    const httpSpy = vi.spyOn(http, 'get').mockReturnValue(
      upstreamResponse({
        current: { precipitation: 0, time: '2026-12-12T10:00' },
        current_units: { precipitation: 'mm' },
      }),
    );

    await service.getKorelasi({ lat: -6.201, lon: 106.801 });
    const cached = await service.getKorelasi({ lat: -6.204, lon: 106.804 });

    expect(httpSpy).toHaveBeenCalledTimes(1);
    expect(cached.curah_hujan).toMatchObject({
      nilai: 0,
      latitude: -6.204,
      longitude: 106.804,
    });
  });

  it('expires rainfall cache after RAIN_CACHE_TTL_SECONDS', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    magmaGet.mockResolvedValue(magmaPayload);
    const http = module.get<HttpService>(HttpService);
    const httpSpy = vi.spyOn(http, 'get').mockReturnValue(
      upstreamResponse({
        current: { precipitation: 0.4, time: '2026-12-12T10:00' },
        current_units: { precipitation: 'mm' },
      }),
    );

    await service.getKorelasi({ lat: -6.2, lon: 106.8 });
    vi.advanceTimersByTime(600_001);
    await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(httpSpy).toHaveBeenCalledTimes(2);
  });

  it('returns the last cached MAGMA response as stale after an upstream failure', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    magmaGet.mockResolvedValueOnce(magmaPayload);
    const fresh = await service.getKorelasi();
    vi.advanceTimersByTime(120_001);
    magmaGet.mockRejectedValueOnce(new Error('upstream error'));

    const stale = await service.getKorelasi();

    expect(stale.data).toEqual(fresh.data);
    expect(stale.metadata.fetched_at).toBe(fresh.metadata.fetched_at);
    expect(stale.metadata.stale).toBe(true);
  });

  it('returns a structured service error if MAGMA fails without cached data', async () => {
    magmaGet.mockRejectedValue(new Error('upstream error'));

    await expect(service.getKorelasi()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

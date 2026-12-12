import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import {
  MagmaEarthquakeLatestPayload,
} from './magma-earthquake.mapper';
import { KorelasiService } from './korelasi.service';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const magmaPayload = JSON.parse(
  readFileSync(
    resolve(__dirname, '../../test/fixtures/earthquake-latest.json'),
    'utf8',
  ),
) as MagmaEarthquakeLatestPayload;

function upstreamResponse(data: unknown) {
  return of({ data }) as never;
}

describe('KorelasiService', () => {
  let service: KorelasiService;
  let module: TestingModule;
  let get: jest.Mock;
  let config: Record<string, string>;

  beforeEach(async () => {
    config = {
      CACHE_TTL_SECONDS: '120',
      RAIN_CACHE_TTL_SECONDS: '600',
      MAGMA_BASE_URL: 'https://vsi.esdm.go.id/data/api/',
      MAGMA_TOKEN: 'test-token',
    };
    get = jest.fn((key: string, defaultValue?: string) =>
      config[key] ?? defaultValue,
    );
    module = await Test.createTestingModule({
      providers: [
        KorelasiService,
        {
          provide: HttpService,
          useValue: { get: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: { get },
        },
      ],
    }).compile();
    service = module.get<KorelasiService>(KorelasiService);
  });

  afterEach(async () => {
    await module.close();
    jest.useRealTimers();
  });

  it('fetches MAGMA data and returns a no-location rainfall explanation', async () => {
    const http = module.get<HttpService>(HttpService);
    jest.spyOn(http, 'get').mockReturnValue(upstreamResponse(magmaPayload));

    const response = await service.getKorelasi();

    expect(http.get).toHaveBeenCalledWith(
      'https://vsi.esdm.go.id/data/api/v2/earthquake-tsunami/latest',
      { headers: { Authorization: 'Bearer test-token' } },
    );
    expect(response.data.id).toBe(magmaPayload.data.id);
    expect(response.curah_hujan).toMatchObject({
      nilai: null,
      interval_detik: null,
      keterangan: 'lokasi tidak tersedia',
      sumber: 'Open-Meteo',
      latitude: null,
      longitude: null,
    });
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('requests current precipitation with axios params and source units', async () => {
    const http = module.get<HttpService>(HttpService);
    jest.spyOn(http, 'get').mockImplementation((url: string) => {
      if (url === OPEN_METEO_URL) {
        return upstreamResponse({
          current: {
            precipitation: 0.6,
            time: '2026-12-12T10:00',
            interval: 900,
          },
          current_units: { precipitation: 'mm' },
        });
      }
      return upstreamResponse(magmaPayload);
    });

    const response = await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(http.get).toHaveBeenNthCalledWith(2, OPEN_METEO_URL, {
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
    const http = module.get<HttpService>(HttpService);
    jest.spyOn(http, 'get').mockImplementation((url: string) => {
      if (url === OPEN_METEO_URL) {
        return throwError(() => new Error('upstream failure'));
      }
      return upstreamResponse(magmaPayload);
    });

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
    const http = module.get<HttpService>(HttpService);
    jest.spyOn(http, 'get').mockImplementation((url: string) => {
      if (url === OPEN_METEO_URL) {
        return upstreamResponse({
          current: { precipitation: 0, time: '2026-12-12T10:00' },
          current_units: { precipitation: 'mm' },
        });
      }
      return upstreamResponse(magmaPayload);
    });

    await service.getKorelasi({ lat: -6.201, lon: 106.801 });
    const cached = await service.getKorelasi({ lat: -6.204, lon: 106.804 });

    expect(
      jest
        .mocked(http.get)
        .mock.calls.filter(([url]) => url === OPEN_METEO_URL),
    ).toHaveLength(1);
    expect(cached.curah_hujan).toMatchObject({
      nilai: 0,
      latitude: -6.204,
      longitude: 106.804,
    });
  });

  it('expires rainfall cache after RAIN_CACHE_TTL_SECONDS', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    const http = module.get<HttpService>(HttpService);
    jest.spyOn(http, 'get').mockImplementation((url: string) => {
      if (url === OPEN_METEO_URL) {
        return upstreamResponse({
          current: { precipitation: 0.4, time: '2026-12-12T10:00' },
          current_units: { precipitation: 'mm' },
        });
      }
      return upstreamResponse(magmaPayload);
    });

    await service.getKorelasi({ lat: -6.2, lon: 106.8 });
    jest.advanceTimersByTime(600_001);
    await service.getKorelasi({ lat: -6.2, lon: 106.8 });

    expect(
      jest
        .mocked(http.get)
        .mock.calls.filter(([url]) => url === OPEN_METEO_URL),
    ).toHaveLength(2);
  });

  it('returns the last cached MAGMA response as stale after an upstream failure', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    const http = module.get<HttpService>(HttpService);
    const getSpy = jest.spyOn(http, 'get');
    getSpy.mockReturnValueOnce(upstreamResponse(magmaPayload));
    const fresh = await service.getKorelasi();
    jest.advanceTimersByTime(120_001);
    getSpy.mockReturnValueOnce(throwError(() => new Error('upstream error')));

    const stale = await service.getKorelasi();

    expect(stale.data).toEqual(fresh.data);
    expect(stale.metadata.fetched_at).toBe(fresh.metadata.fetched_at);
    expect(stale.metadata.stale).toBe(true);
  });

  it('waits at least three seconds between MAGMA requests', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    config.CACHE_TTL_SECONDS = '1';
    const http = module.get<HttpService>(HttpService);
    const getSpy = jest
      .spyOn(http, 'get')
      .mockReturnValue(upstreamResponse(magmaPayload));
    await service.getKorelasi();
    jest.advanceTimersByTime(1_001);

    const nextRequest = service.getKorelasi();
    await Promise.resolve();
    expect(getSpy).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1_998);
    await Promise.resolve();
    expect(getSpy).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1);

    await expect(nextRequest).resolves.toMatchObject({
      metadata: { stale: false },
    });
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('returns a structured service error if MAGMA fails without cached data', async () => {
    jest
      .spyOn(module.get<HttpService>(HttpService), 'get')
      .mockReturnValue(throwError(() => new Error('upstream error')));

    await expect(service.getKorelasi()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

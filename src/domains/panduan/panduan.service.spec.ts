import { HttpService } from '@nestjs/axios';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { of } from 'rxjs';
import { vi, type Mock } from 'vitest';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto.js';
import { PanduanService } from './panduan.service.js';

describe('PanduanService', () => {
  let service: PanduanService;
  let module: TestingModule;
  let post: Mock;
  let config: Record<string, string>;
  let configGet: Mock;

  beforeEach(async () => {
    post = vi.fn();
    config = { CACHE_TTL_SECONDS: '120' };
    configGet = vi.fn(
      (key: string, defaultValue?: string) => config[key] ?? defaultValue,
    );
    module = await Test.createTestingModule({
      providers: [
        PanduanService,
        { provide: HttpService, useValue: { post } },
        { provide: ConfigService, useValue: { get: configGet } },
      ],
    }).compile();
    service = module.get<PanduanService>(PanduanService);
  });

  afterEach(async () => {
    await module.close();
    vi.useRealTimers();
  });

  it('accepts numeric query strings only within coordinate and radius bounds', async () => {
    const valid = plainToInstance(TitikKumpulQueryDto, {
      lat: '-6.2',
      lng: '106.8',
      radius: '5000',
    });
    const invalid = plainToInstance(TitikKumpulQueryDto, {
      lat: '91',
      lng: '106.8',
      radius: '5001',
    });

    await expect(validate(valid)).resolves.toHaveLength(0);
    await expect(validate(invalid)).resolves.toHaveLength(2);
  });

  it('maps Overpass results and caches the response', async () => {
    post.mockReturnValue(
      of({
        data: {
          elements: [
            {
              type: 'node',
              id: 21,
              lat: -6.2,
              lon: 106.8,
              tags: { name: 'Assembly location' },
            },
            {
              type: 'way',
              id: 22,
              center: { lat: -6.3, lon: 106.9 },
              tags: { emergency: 'assembly_point' },
            },
          ],
        },
      }),
    );
    const query = { lat: -6, lng: 106, radius: 5000 };

    const response = await service.getTitikKumpul(query);

    expect(response).toEqual({
      data: [
        {
          id: 'node/21',
          nama: 'Assembly location',
          lat: -6.2,
          lng: 106.8,
        },
        { id: 'way/22', nama: null, lat: -6.3, lng: 106.9 },
      ],
      attribution: '© OpenStreetMap contributors',
      license: 'ODbL',
    });
    expect(post.mock.calls[0][1]).toContain('emergency%22%3D%22assembly_point');
    await expect(service.getTitikKumpul(query)).resolves.toEqual(response);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('returns an empty result without creating substitute points', async () => {
    post.mockReturnValue(of({ data: { elements: [] } }));

    const response = await service.getTitikKumpul({
      lat: -6,
      lng: 106,
      radius: 1000,
    });

    expect(response.data).toEqual([]);
    expect(response.attribution).toBe('© OpenStreetMap contributors');
    expect(response.license).toBe('ODbL');
  });

  it('expires cached Overpass responses after CACHE_TTL_SECONDS', async () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-12-12T00:00:00.000Z'));
    post.mockReturnValue(of({ data: { elements: [] } }));
    const query = { lat: -6, lng: 106, radius: 1000 };

    await service.getTitikKumpul(query);
    vi.advanceTimersByTime(120_001);
    await service.getTitikKumpul(query);

    expect(post).toHaveBeenCalledTimes(2);
  });

  it('hides upstream errors behind a safe service error', async () => {
    post.mockReturnValue(of({ data: null }));

    await expect(
      service.getTitikKumpul({ lat: -6, lng: 106, radius: 1000 }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

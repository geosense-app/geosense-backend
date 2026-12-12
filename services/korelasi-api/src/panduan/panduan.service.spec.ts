import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { HttpService } from '@nestjs/axios';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { Cache } from 'cache-manager';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { of } from 'rxjs';
import { TitikKumpulQueryDto } from './dto/titik-kumpul-query.dto';
import { PanduanService } from './panduan.service';

// Exercises Overpass filtering, response mapping, caching, and safe failures.
describe('PanduanService', () => {
  let service: PanduanService;
  let module: TestingModule;
  let post: jest.Mock;
  let cache: { get: jest.Mock; set: jest.Mock };

  beforeEach(async () => {
    post = jest.fn();
    cache = {
      get: jest.fn().mockResolvedValue(undefined),
      set: jest.fn().mockResolvedValue(undefined),
    };
    module = await Test.createTestingModule({
      providers: [
        PanduanService,
        { provide: HttpService, useValue: { post } },
        { provide: CACHE_MANAGER, useValue: cache as unknown as Cache },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('5') },
        },
      ],
    }).compile();
    service = module.get<PanduanService>(PanduanService);
  });

  afterEach(async () => {
    await module.close();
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

  it('maps Overpass results and caches them with the configured TTL', async () => {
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

    await expect(
      service.getTitikKumpul({ lat: -6, lng: 106, radius: 5000 }),
    ).resolves.toEqual({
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
    expect(cache.set).toHaveBeenCalledWith(
      'assembly-points:-6:106:5000',
      expect.any(Array),
      5000,
    );
  });

  it('returns an empty result without creating substitute points', async () => {
    post.mockReturnValue(of({ data: { elements: [] } }));

    const response = await service.getTitikKumpul({
      lat: -6,
      lng: 106,
      radius: 1000,
    });

    expect(response.data).toEqual([]);
    expect(cache.set).toHaveBeenCalledWith(
      'assembly-points:-6:106:1000',
      [],
      5000,
    );
  });

  it('serves a cached response without calling Overpass again', async () => {
    cache.get.mockResolvedValue([
      { id: 'node/21', nama: null, lat: -6.2, lng: 106.8 },
    ]);

    const response = await service.getTitikKumpul({
      lat: -6,
      lng: 106,
      radius: 1000,
    });

    expect(response.data).toHaveLength(1);
    expect(post).not.toHaveBeenCalled();
  });

  it('hides upstream errors behind a safe service error', async () => {
    post.mockReturnValue(
      of({
        data: null,
      }),
    );

    await expect(
      service.getTitikKumpul({ lat: -6, lng: 106, radius: 1000 }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { firstValueFrom, take, toArray } from 'rxjs';
import { LocationService } from '../geospatial/location/location.service.js';
import { JsonKeluargaRepository } from './json-keluarga.repository.js';
import { renderCheckinPage } from './keluarga-checkin-page.js';
import { KeluargaCheckinDto } from './keluarga.dto.js';
import { KELUARGA_REPOSITORY } from './keluarga.repository.js';
import { KeluargaService } from './keluarga.service.js';

describe('KeluargaService & JsonKeluargaRepository', () => {
  let service: KeluargaService;
  let module: TestingModule;
  let tmpDir: string;
  let dataFile: string;
  let myLocation: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'geosense-keluarga-'));
    dataFile = path.join(tmpDir, 'keluarga.json');
    myLocation = vi.fn().mockResolvedValue({
      success: true,
      data: {
        provinsi: 'DI Yogyakarta',
        kab_kota: 'Sleman',
        volcano: { id: 1, namobj: 'KRB II Merapi', remark: 'KRB II', indga: 2 },
        volcano_advisory: null,
        ground_movement: null,
        earthquake: null,
        tsunami: null,
      },
    });

    module = await Test.createTestingModule({
      providers: [
        KeluargaService,
        {
          provide: KELUARGA_REPOSITORY,
          useClass: JsonKeluargaRepository,
        },
        {
          provide: LocationService,
          useValue: { myLocation },
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string) => {
              if (key === 'keluarga.dataFile') return dataFile;
              if (key === 'keluarga.publicBaseUrl')
                return 'https://api.geosense.test';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    await module.init();
    service = module.get(KeluargaService);
  });

  afterEach(async () => {
    await module.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('creates a group, persists to disk, joins members, and prioritizes BUTUH_BANTUAN in summary', async () => {
    const created = await service.createGroup({
      groupName: 'Keluarga Budi',
      creatorName: 'Budi',
    });

    expect(created.group.code).toMatch(/^KEL-[A-Z0-9]{6}$/);
    expect(created.group.groupCheckinUrl).toBe(
      `https://api.geosense.test/keluarga/checkin/group/${created.group.code}`,
    );
    expect(created.member.status).toBe('BELUM_LAPOR');
    expect(created.member.checkinUrl).toContain(
      `https://api.geosense.test/keluarga/checkin/${created.member.checkinToken}`,
    );

    const ibu = await service.joinGroup(created.group.code, {
      name: 'Ibu',
      role: 'Orang Tua',
    });

    await service.checkinByToken(created.member.checkinToken, {
      status: 'AMAN',
      latitude: -7.542,
      longitude: 110.446,
      accuracyMeters: 12,
      note: 'Sudah di rumah aman',
    });

    await service.checkinByToken(ibu.member.checkinToken, {
      status: 'BUTUH_BANTUAN',
      latitude: -7.55,
      longitude: 110.45,
      note: 'Butuh evakuasi',
    });

    const view = await service.getGroup(created.group.code);
    expect(view.summary).toEqual({
      total: 2,
      aman: 1,
      evakuasi: 0,
      butuhBantuan: 1,
      belumLapor: 0,
    });
    expect(view.members[0].name).toBe('Ibu');
    expect(view.members[0].status).toBe('BUTUH_BANTUAN');
    expect(view.members[0].hazardSummary).toEqual({
      provinsi: 'DI Yogyakarta',
      kab_kota: 'Sleman',
      inHazardZone: true,
      zones: ['KRB Gunung Api (KRB II Merapi)'],
    });

    const raw = JSON.parse(await fs.readFile(dataFile, 'utf8'));
    expect(raw.groups).toHaveLength(1);
    expect(raw.members).toHaveLength(2);
  });

  it('still completes emergency check-in if LocationService fails', async () => {
    myLocation.mockRejectedValueOnce(new Error('MAGMA unavailable'));
    const created = await service.createGroup({
      groupName: 'Keluarga Ani',
      creatorName: 'Ani',
    });

    const res = await service.checkinByToken(created.member.checkinToken, {
      status: 'EVAKUASI',
      latitude: -7.5,
      longitude: 110.4,
    });

    expect(res.member.status).toBe('EVAKUASI');
    expect(res.member.hazardSummary).toBeNull();
    expect(res.member.latitude).toBe(-7.5);
  });

  it('streams initial snapshot and real-time updates over SSE observable', async () => {
    const created = await service.createGroup({
      groupName: 'Keluarga Live',
      creatorName: 'Andi',
    });

    const stream$ = await service.subscribeToGroup(created.group.code);
    const eventsPromise = firstValueFrom(stream$.pipe(take(2), toArray()));

    await service.checkinByGroup(created.group.code, {
      name: 'Adik',
      status: 'AMAN',
      latitude: -6.9,
      longitude: 107.6,
    });

    const events = await eventsPromise;
    expect(events).toHaveLength(2);
    expect((events[0].data as { type: string }).type).toBe('snapshot');
    expect((events[1].data as { type: string }).type).toBe('member_updated');
  });

  it('escapes HTML safely in the no-download web check-in page', () => {
    const html = renderCheckinPage({
      mode: 'member',
      group: {
        id: 'g1',
        code: 'KEL-123456',
        name: '<script>alert(1)</script>',
        createdAt: '2026-12-12T00:00:00.000Z',
        updatedAt: '2026-12-12T00:00:00.000Z',
      },
      member: {
        id: 'm1',
        groupId: 'g1',
        name: '<b>Ibu</b>',
        role: null,
        status: 'BELUM_LAPOR',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        note: null,
        hazardSummary: null,
        checkinToken: 'tok_123456789012',
        lastUpdatedAt: null,
        createdAt: '2026-12-12T00:00:00.000Z',
      },
      submitUrl: '/keluarga/checkin/tok_123456789012',
    });

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Ibu&lt;/b&gt;');
  });

  it('validates partial coordinates in KeluargaCheckinDto', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    });
    const metadata = { type: 'body' as const, metatype: KeluargaCheckinDto };

    await expect(
      pipe.transform({ status: 'AMAN' }, metadata),
    ).resolves.toMatchObject({ status: 'AMAN' });

    await expect(
      pipe.transform({ status: 'AMAN', latitude: -7.5 }, metadata),
    ).rejects.toThrow();
  });
});

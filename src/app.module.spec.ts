import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { promises as fs } from 'node:fs';
import request from 'supertest';
import { MagmaHttpService } from './magma/http/magma-http.service.js';
import { PanduanService } from './domains/panduan/panduan.service.js';

describe('AppModule integration', () => {
  const originalEnv = { ...process.env };
  const testKeluargaFile = '.data/test-keluarga-app-spec.json';

  beforeEach(() => {
    process.env.MAGMA_BASE_URL = 'https://magma.example.test';
    process.env.MAGMA_APP_ID = '11111111-1111-1111-1111-111111111111';
    process.env.MAGMA_SECRET_KEY = 'test-secret';
    process.env.MAGMA_TOKEN_FILE = '.magma/test-token-not-used.json';
    process.env.KELUARGA_DATA_FILE = testKeluargaFile;
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    await fs.rm(testKeluargaFile, { force: true });
  });

  it('boots AppModule and exposes /health, /korelasi, /api/v1/korelasi, /panduan/titik-kumpul, and /api/v1/panduan/titik-kumpul', async () => {
    const { AppModule } = await import('./app.module.js');

    const magmaGet = vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'eq-1',
        judul: 'Gempa Uji',
        deskripsi: '<p>Deskripsi</p>',
        rekomendasi: '<p>Rekomendasi</p>',
        date: '2026-12-12 10:00:00',
        local_datetime: '2026-12-12 10:00:00',
        time_zone: 'WIB',
        magnitude: 4.5,
        kedalaman: 10,
        latitude: -6.2,
        longitude: 106.8,
        lokasi: 'Jawa Barat',
        kota_terdekat: 'Bandung',
        zone: 'WIB',
        intensitas: null,
        berpotensi_tsunami: false,
        url: 'https://magma.example.test/eq/1',
        thumbnail: '',
        share: { url: '', description: '' },
      },
    });
    const getTitikKumpul = vi.fn().mockResolvedValue({
      data: [],
      attribution: '© OpenStreetMap contributors',
      license: 'ODbL',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MagmaHttpService)
      .useValue({ get: magmaGet })
      .overrideProvider(PanduanService)
      .useValue({ getTitikKumpul })
      .compile();

    const app = moduleRef.createNestApplication();
    app.enableCors({ origin: '*' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    const server = app.getHttpServer();

    const healthRes = await request(server).get('/health').expect(200);
    expect(healthRes.body).toEqual({ status: 'ok' });
    expect(healthRes.headers['access-control-allow-origin']).toBe('*');

    const korelasiRes = await request(server).get('/korelasi').expect(200);
    expect(korelasiRes.body.data.id).toBe('eq-1');

    const korelasiV1Res = await request(server).get('/api/v1/korelasi').expect(200);
    expect(korelasiV1Res.body.data.id).toBe('eq-1');

    await request(server)
      .get('/panduan/titik-kumpul?lat=-6.2&lng=106.8&radius=1000')
      .expect(200);
    await request(server)
      .get('/api/v1/panduan/titik-kumpul?lat=-6.2&lng=106.8&radius=1000')
      .expect(200);
    await request(server)
      .get('/api/v1/panduan/titik-kumpul?lat=-6.2&lng=106.8&radius=99999')
      .expect(400);

    const keluargaCreate = await request(server)
      .post('/keluarga/groups')
      .send({ groupName: 'Keluarga Uji', creatorName: 'Sari' })
      .expect(201);
    const groupCode = keluargaCreate.body.group.code as string;
    const token = keluargaCreate.body.member.checkinToken as string;

    const webPage = await request(server)
      .get(`/keluarga/checkin/${token}`)
      .expect(200);
    expect(webPage.headers['content-type']).toContain('text/html');
    expect(webPage.text).toContain('Keluarga Uji');

    const groupPage = await request(server)
      .get(`/keluarga/checkin/group/${groupCode}`)
      .expect(200);
    expect(groupPage.text).toContain('Pilih atau Tulis Nama Anda');

    await app.close();
  }, 20_000);
});

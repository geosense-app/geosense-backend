import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  MagmaEarthquakeLatestPayload,
  mapMagmaEarthquakeLatest,
} from './magma-earthquake.mapper.js';

describe('mapMagmaEarthquakeLatest', () => {
  const fixture = JSON.parse(
    readFileSync(
      resolve(import.meta.dirname, '../../../test/fixtures/earthquake-latest.json'),
      'utf8',
    ),
  ) as MagmaEarthquakeLatestPayload;

  it('maps source fields without interpreting values and converts HTML to text', () => {
    const fetchedAt = '2026-12-12T00:00:00.000Z';

    const result = mapMagmaEarthquakeLatest(fixture, fetchedAt);

    expect(result.data).toMatchObject({
      id: fixture.data.id,
      judul: fixture.data.judul,
      magnitude: fixture.data.magnitude,
      kedalaman: fixture.data.kedalaman,
      local_datetime: fixture.data.local_datetime,
      time_zone: fixture.data.time_zone,
      lokasi: fixture.data.lokasi,
      kota_terdekat: fixture.data.kota_terdekat,
      latitude: fixture.data.latitude,
      longitude: fixture.data.longitude,
      berpotensi_tsunami: fixture.data.berpotensi_tsunami,
      intensitas: null,
      sumber_url: fixture.data.url,
    });
    expect(result.data.deskripsi_teks).toContain(
      'Gempa bumi terjadi pada hari Minggu, tanggal 22 November 2026',
    );
    expect(result.data.deskripsi_teks).toContain('–');
    expect(result.data.rekomendasi_teks).toContain(
      '1. Masyarakat diimbau untuk tetap tenang',
    );
    expect(result.data.rekomendasi_teks).toContain(
      '5. Bangunan di daerah rawan gempa bumi',
    );
    expect(result.metadata).toEqual({
      sumber: 'MAGMA Indonesia, PVMBG',
      fetched_at: fetchedAt,
      stale: false,
      disclaimer: 'Aplikasi ini bukan kanal peringatan resmi PVMBG',
    });
    expect(Object.keys(result)).toEqual(['data', 'metadata']);
    expect(Object.keys(result.data)).toEqual([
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
  });
});

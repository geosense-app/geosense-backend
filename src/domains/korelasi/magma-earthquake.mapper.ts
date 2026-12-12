import { convert } from 'html-to-text';

export interface MagmaEarthquakeLatestData {
  id: string;
  judul: string;
  deskripsi: string;
  rekomendasi: string;
  date: string;
  local_datetime: string;
  time_zone: string;
  magnitude: number;
  kedalaman: number;
  latitude: number;
  longitude: number;
  lokasi: string;
  kota_terdekat: string;
  zone: string;
  intensitas: unknown;
  berpotensi_tsunami: boolean;
  url: string;
  thumbnail: string;
  share: { url: string; description: string };
}

export interface MagmaEarthquakeLatestPayload {
  success: boolean;
  data: MagmaEarthquakeLatestData;
}

export interface MappedEarthquakeResponse {
  data: {
    id: string;
    judul: string;
    magnitude: number;
    kedalaman: number;
    local_datetime: string;
    time_zone: string;
    lokasi: string;
    kota_terdekat: string;
    latitude: number;
    longitude: number;
    berpotensi_tsunami: boolean;
    intensitas: unknown;
    deskripsi_teks: string;
    rekomendasi_teks: string;
    sumber_url: string;
  };
  metadata: {
    sumber: 'MAGMA Indonesia, PVMBG';
    fetched_at: string;
    stale: boolean;
    disclaimer: 'Aplikasi ini bukan kanal peringatan resmi PVMBG';
  };
}

export function mapMagmaEarthquakeLatest(
  payload: MagmaEarthquakeLatestPayload,
  fetchedAt: string,
): MappedEarthquakeResponse {
  const { data } = payload;
  return {
    data: {
      id: data.id,
      judul: data.judul,
      magnitude: data.magnitude,
      kedalaman: data.kedalaman,
      local_datetime: data.local_datetime,
      time_zone: data.time_zone,
      lokasi: data.lokasi,
      kota_terdekat: data.kota_terdekat,
      latitude: data.latitude,
      longitude: data.longitude,
      berpotensi_tsunami: data.berpotensi_tsunami,
      intensitas: data.intensitas,
      deskripsi_teks: convert(data.deskripsi, {
        preserveNewlines: true,
        wordwrap: false,
      }),
      rekomendasi_teks: convert(data.rekomendasi, {
        preserveNewlines: true,
        wordwrap: false,
      }),
      sumber_url: data.url,
    },
    metadata: {
      sumber: 'MAGMA Indonesia, PVMBG',
      fetched_at: fetchedAt,
      stale: false,
      disclaimer: 'Aplikasi ini bukan kanal peringatan resmi PVMBG',
    },
  };
}

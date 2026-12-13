export interface EarthquakeStudy {
  id: string;
  judul: string;
  /** HTML */
  deskripsi: string;
  /** HTML */
  rekomendasi: string;
  /** Sama dengan local_datetime (legacy) */
  date: string;
  local_datetime: string;
  time_zone: 'WIB';
  /** Skala Richter (SR) */
  magnitude: number;
  /** Kedalaman hiposenter (km) */
  kedalaman: number;
  latitude: number;
  longitude: number;
  lokasi: string;
  kota_terdekat: string;
  /** Sama dengan time_zone (legacy) */
  zone: string;
  /** Skala MMI; null bila belum dilaporkan */
  intensitas: string | null;
  berpotensi_tsunami: boolean;
  url: string;
  thumbnail: string | null;
  share: { url: string; description: string };
}

export interface NearbyEarthquake {
  id: string;
  /** Kunci dedupe notifikasi di aplikasi. */
  dedupe_key: string;
  judul: string;
  magnitude: number;
  kedalaman: number;
  latitude: number;
  longitude: number;
  lokasi: string;
  kota_terdekat: string;
  local_datetime: string;
  time_zone: string;
  intensitas: string | null;
  berpotensi_tsunami: boolean;
  url: string;
  distance_km: number;
  age_minutes: number;
  notification: import('../common/geohazard.types.js').NearbyNotification;
}
